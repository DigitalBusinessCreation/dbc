import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { CREDIT_PACKS, planFromPriceId, type Plan } from "@/lib/pricing";

/**
 * Stripe webhook — the ONLY place credits/plans are granted.
 * Clicking "Buy" grants nothing; this endpoint fires after Stripe confirms
 * payment. Endpoints to register (sandbox first, then live):
 *   https://digitalbusinesscreation.com/api/stripe/webhook
 * Events: checkout.session.completed, invoice.paid,
 *         customer.subscription.updated, customer.subscription.deleted
 *
 * Metadata contract (set by app/checkout/actions.ts):
 *   checkout session: { user_id, plan_id | pack_id, interval?, kind? }
 *   subscription:     { user_id, plan_id, interval }
 *
 * Idempotency: every credit movement goes through apply_credit_transaction
 * with reference = the Stripe session/invoice id; the ledger's
 * UNIQUE(kind, reference) makes Stripe retries safe. Subscription/profile
 * writes are upserts keyed on the Stripe ids, so replays converge.
 */

// Stripe needs the raw body for signature verification — no body parsing.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Admin = ReturnType<typeof createServiceRoleClient>;

/** Resolve the DBC user for a Stripe customer: subscription/session metadata
 *  first, then the profiles.stripe_customer_id link. */
async function resolveUserId(
  admin: Admin,
  metadataUserId: string | undefined,
  customerId: string | null
): Promise<string | null> {
  if (metadataUserId) return metadataUserId;
  if (customerId) {
    const { data } = await admin
      .from("profiles")
      .select("id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle();
    if (data?.id) return data.id;
  }
  return null;
}

function customerIdOf(value: string | Stripe.Customer | Stripe.DeletedCustomer | null): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/** Upsert the subscriptions mirror row + set profiles.plan from a Stripe
 *  subscription object. Returns the resolved plan, or null if the price id
 *  isn't a DBC plan price. */
async function syncSubscription(
  admin: Admin,
  userId: string,
  subscription: Stripe.Subscription
): Promise<{ plan: Plan; interval: "month" | "year" } | null> {
  const item = subscription.items.data[0];
  const resolved = planFromPriceId(item?.price?.id);
  if (!resolved) return null;
  const { plan, interval } = resolved;

  // current_period_end lives on the subscription in the pinned API version
  // (2024-12-18) and moved to the item in later versions — read both safely.
  const itemPeriodEnd = (
    item as { current_period_end?: number } | undefined
  )?.current_period_end;
  const periodEnd = itemPeriodEnd ?? subscription.current_period_end;

  await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: customerIdOf(subscription.customer) ?? "",
      plan: plan.id,
      billing_interval: interval,
      status: subscription.status,
      current_period_end: periodEnd
        ? new Date(periodEnd * 1000).toISOString()
        : null,
      cancel_at_period_end: subscription.cancel_at_period_end ?? false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" }
  );

  await admin
    .from("profiles")
    .update({
      plan: plan.id,
      stripe_customer_id: customerIdOf(subscription.customer) ?? undefined,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  return { plan, interval };
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret || webhookSecret.includes("placeholder")) {
    return NextResponse.json({ error: "Missing signature or webhook secret" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    // Signature mismatch → not from Stripe (or wrong secret). Reject.
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createServiceRoleClient(); // bypasses RLS — server only

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        if (!userId) break; // not a DBC checkout — ignore

        // Always link the Stripe customer to the profile.
        const customerId = customerIdOf(session.customer);
        if (customerId) {
          await admin
            .from("profiles")
            .update({ stripe_customer_id: customerId })
            .eq("id", userId);
        }

        if (session.mode === "payment" && session.metadata?.pack_id) {
          // ── Credit pack purchase ────────────────────────────────────
          const pack = CREDIT_PACKS.find((p) => p.id === session.metadata!.pack_id);
          if (pack) {
            await admin.rpc("apply_credit_transaction", {
              p_user_id: userId,
              p_kind: "pack_purchase",
              p_amount: pack.credits,
              p_description: `${pack.name} — ${pack.credits} credits`,
              p_reference: session.id, // idempotent per checkout session
            });
          }
        } else if (session.mode === "subscription" && session.subscription) {
          // ── New subscription ────────────────────────────────────────
          // Sync plan + subscription row now; the first month's credits
          // are granted by invoice.paid, which Stripe fires right after.
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await syncSubscription(admin, userId, subscription);
        }
        // mode "payment" + metadata.kind "dfy": Done-For-You is fulfilled
        // manually by Marcela (kickoff call); the customer link above is
        // all the automation it needs.
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        // API shape changed in 2025-03-31.basil+: invoice.subscription was
        // removed; the subscription id now lives at
        // invoice.parent.subscription_details.subscription. The webhook
        // destination may deliver either shape — support both.
        const invoiceAny = invoice as unknown as {
          subscription?: string | { id: string } | null;
          parent?: {
            subscription_details?: {
              subscription?: string | { id: string } | null;
            } | null;
          } | null;
        };
        const subscriptionRef =
          invoiceAny.subscription ??
          invoiceAny.parent?.subscription_details?.subscription ??
          null;
        if (!subscriptionRef) break; // one-time invoice — nothing recurring to grant

        const subscriptionId =
          typeof subscriptionRef === "string" ? subscriptionRef : subscriptionRef.id;
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const customerId = customerIdOf(invoice.customer) ?? customerIdOf(subscription.customer);

        const userId = await resolveUserId(
          admin,
          subscription.metadata?.user_id,
          customerId
        );
        if (!userId) {
          console.error(`invoice.paid ${invoice.id}: could not resolve DBC user`);
          break;
        }

        const synced = await syncSubscription(admin, userId, subscription);
        if (!synced) {
          console.error(`invoice.paid ${invoice.id}: price is not a DBC plan price`);
          break;
        }

        // Monthly plan credits — granted on every paid invoice (first month
        // and every renewal, monthly or annual billing alike).
        const { error } = await admin.rpc("apply_credit_transaction", {
          p_user_id: userId,
          p_kind: "subscription_grant",
          p_amount: synced.plan.creditsPerMonth,
          p_description: `${synced.plan.name} plan — ${synced.plan.creditsPerMonth} monthly credits`,
          p_reference: invoice.id, // idempotent per invoice
        });
        if (error) throw error;
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await resolveUserId(
          admin,
          subscription.metadata?.user_id,
          customerIdOf(subscription.customer)
        );
        if (userId) await syncSubscription(admin, userId, subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = await resolveUserId(
          admin,
          subscription.metadata?.user_id,
          customerIdOf(subscription.customer)
        );
        if (userId) {
          // Mark the mirror row canceled and downgrade the profile to free.
          await admin
            .from("subscriptions")
            .update({ status: "canceled", updated_at: new Date().toISOString() })
            .eq("stripe_subscription_id", subscription.id);
          await admin
            .from("profiles")
            .update({ plan: "starter", updated_at: new Date().toISOString() })
            .eq("id", userId);
        }
        break;
      }

      default:
        // Unhandled event types are acknowledged so Stripe stops retrying.
        break;
    }
  } catch (err) {
    // Return 500 so Stripe retries — safe because credit writes are idempotent.
    console.error(`Stripe webhook handler failed for ${event.type}:`, err);
    return NextResponse.json({ error: "Handler failure" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
