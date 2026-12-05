"use server";

import { stripe, isStripeConfigured, appUrl } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { PLANS, CREDIT_PACKS, planPriceId, packPriceId, dfyPriceId } from "@/lib/pricing";

/**
 * Stripe Checkout Session creation.
 *
 * Metadata contract (consumed by app/api/stripe/webhook/route.ts):
 *   session.metadata = { user_id, plan_id | pack_id, interval?, kind? }
 *   subscription_data.metadata = { user_id, plan_id, interval }  (plans)
 *
 * Nothing is granted here — credits/plans are fulfilled ONLY by the webhook
 * after Stripe confirms payment.
 */

export type CheckoutRequest =
  | { kind: "plan"; planId: string; interval: "month" | "year"; returnPath?: string }
  | { kind: "pack"; packId: string; returnPath?: string }
  | { kind: "dfy"; returnPath?: string };

export type CheckoutResult = { url: string } | { error: string };

export async function createCheckoutSession(req: CheckoutRequest): Promise<CheckoutResult> {
  if (!isStripeConfigured()) {
    return { error: "stripe_not_configured" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "sign_in_required" };
  }

  // Reuse the customer's Stripe customer id when we already have one.
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  const customerFields = profile?.stripe_customer_id
    ? { customer: profile.stripe_customer_id }
    : { customer_email: user.email ?? undefined };

  const origin = appUrl();
  const cancelPath = req.returnPath && req.returnPath.startsWith("/") ? req.returnPath : "/#pricing";

  try {
    if (req.kind === "plan") {
      const plan = PLANS.find((p) => p.id === req.planId);
      const priceId = plan ? planPriceId(plan, req.interval) : undefined;
      if (!plan || !priceId) return { error: "unknown_plan" };

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        ...customerFields,
        automatic_tax: { enabled: true },
        metadata: { user_id: user.id, plan_id: plan.id, interval: req.interval },
        subscription_data: {
          metadata: { user_id: user.id, plan_id: plan.id, interval: req.interval },
        },
        success_url: `${origin}/dashboard?checkout=success`,
        cancel_url: `${origin}${cancelPath}`,
      });
      return session.url ? { url: session.url } : { error: "no_session_url" };
    }

    if (req.kind === "pack") {
      const pack = CREDIT_PACKS.find((p) => p.id === req.packId);
      if (!pack) return { error: "unknown_pack" };

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: packPriceId(pack), quantity: 1 }],
        ...customerFields,
        automatic_tax: { enabled: true },
        metadata: { user_id: user.id, pack_id: pack.id },
        success_url: `${origin}/wallet?checkout=success`,
        cancel_url: `${origin}${cancelPath}`,
      });
      return session.url ? { url: session.url } : { error: "no_session_url" };
    }

    // Done-For-You Launch — one-time payment, fulfilled manually by Marcela
    // (kickoff call + build); the webhook records the customer link.
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: dfyPriceId(), quantity: 1 }],
      ...customerFields,
      automatic_tax: { enabled: true },
      metadata: { user_id: user.id, kind: "dfy" },
      success_url: `${origin}/dashboard?dfy=success`,
      cancel_url: `${origin}${cancelPath}`,
    });
    return session.url ? { url: session.url } : { error: "no_session_url" };
  } catch (err) {
    console.error("createCheckoutSession failed:", err);
    return { error: "checkout_failed" };
  }
}
