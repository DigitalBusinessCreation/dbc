"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient, createServiceRoleClient } from "@/lib/supabase/server";
import { TOOLS } from "@/lib/tools";

/**
 * Credit spend / refund server actions.
 *
 * Pattern (same as the webhook): the SESSION is verified with the user's
 * client first, then the credit movement itself goes through the
 * service-role client calling apply_credit_transaction() — the only path
 * that can write to wallets/ledger (RLS makes them read-only for clients,
 * and EXECUTE on the RPC is granted to service_role only).
 *
 * Idempotency: every movement carries a unique reference; the ledger's
 * UNIQUE(kind, reference) makes retries/duplicates no-ops.
 */

export type SpendResult =
  | { ok: true; balance: number; reference: string }
  | { ok: false; error: string };

export async function spendCredits(toolId: string): Promise<SpendResult> {
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) return { ok: false, error: "unknown_tool" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "sign_in_required" };

  // Balance pre-check (RLS read of the user's own wallet). The RPC also
  // raises on insufficient credits, so the balance can never go below zero
  // even if two spends race.
  const { data: wallet } = await supabase
    .from("credit_wallets")
    .select("balance")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!wallet) return { ok: false, error: "wallet_not_found" };
  if (wallet.balance < tool.credits) return { ok: false, error: "insufficient_credits" };

  const reference = `spend:${user.id}:${tool.id}:${randomUUID()}`;
  const admin = createServiceRoleClient();
  const { data: newBalance, error } = await admin.rpc("apply_credit_transaction", {
    p_user_id: user.id,
    p_kind: "spend",
    p_amount: -tool.credits,
    p_description: `${tool.name} — tool run`,
    p_reference: reference,
  });
  if (error) {
    return {
      ok: false,
      error: error.message.includes("insufficient") ? "insufficient_credits" : "spend_failed",
    };
  }

  revalidatePath("/wallet");
  revalidatePath("/dashboard");
  return { ok: true, balance: newBalance as number, reference };
}

export type RefundResult = { ok: true; balance: number } | { ok: false; error: string };

/**
 * Refund a previous spend (e.g. the tool run failed). `transactionId` is the
 * ledger row id of the original 'spend' transaction. The refund reference is
 * derived from that id, so refunding the same spend twice is a safe no-op,
 * and the RPC restores the balance without inflating lifetime_earned.
 */
export async function refundCredits(transactionId: string): Promise<RefundResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "sign_in_required" };

  // RLS ensures this read can only ever return the user's OWN transaction.
  const { data: tx } = await supabase
    .from("credit_transactions")
    .select("id, kind, amount, description")
    .eq("id", transactionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!tx) return { ok: false, error: "transaction_not_found" };
  if (tx.kind !== "spend") return { ok: false, error: "not_a_spend" };

  const admin = createServiceRoleClient();
  const { data: newBalance, error } = await admin.rpc("apply_credit_transaction", {
    p_user_id: user.id,
    p_kind: "refund",
    p_amount: -tx.amount, // spend amounts are negative → refund is positive
    p_description: `Refund — ${tx.description}`,
    p_reference: `refund:${tx.id}`,
  });
  if (error) return { ok: false, error: "refund_failed" };

  revalidatePath("/wallet");
  revalidatePath("/dashboard");
  return { ok: true, balance: newBalance as number };
}
