"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { spendCredits, refundCredits } from "@/app/wallet/actions";
import { creditApprox } from "@/lib/pricing";

/** Spend button for one tool — cost always shown before spending. */
export function SpendButton({
  toolId,
  toolName,
  credits,
  balance,
}: {
  toolId: string;
  toolName: string;
  credits: number;
  balance: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const affordable = balance >= credits;

  return (
    <div>
      <button
        disabled={isPending || !affordable}
        onClick={() =>
          startTransition(async () => {
            const result = await spendCredits(toolId);
            if (result.ok) {
              setMessage(`Spent ${credits} credits. New balance: ${result.balance}.`);
              router.refresh();
            } else if (result.error === "insufficient_credits") {
              setMessage("Not enough credits — top up with a pack below.");
            } else {
              setMessage("That spend didn't go through. No credits were taken.");
            }
          })
        }
        className="w-full rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:bg-brand-orangeLight disabled:cursor-not-allowed disabled:opacity-40"
      >
        {isPending ? "Spending…" : affordable ? `Run — ${credits} credits (${creditApprox(credits)})` : "Not enough credits"}
      </button>
      <p className="mt-1 text-center text-[11px] text-white/40">{toolName}</p>
      {message ? <p className="mt-1 text-center text-xs text-cyan-bright">{message}</p> : null}
    </div>
  );
}

/** Refund button on a ledger 'spend' row (failed-run refunds). */
export function RefundButton({ transactionId }: { transactionId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  if (done) {
    return <span className="text-xs text-emerald-400">Refunded</span>;
  }

  return (
    <button
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const result = await refundCredits(transactionId);
          if (result.ok) {
            setDone(true);
            router.refresh();
          }
        })
      }
      className="text-xs font-semibold text-cyan-bright underline disabled:opacity-40"
    >
      {isPending ? "Refunding…" : "Refund"}
    </button>
  );
}
