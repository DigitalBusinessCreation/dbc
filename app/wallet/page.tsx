import { createClient } from "@/lib/supabase/server";
import { CREDIT_PACKS, packPerCreditCents } from "@/lib/pricing";
import { TOOLS, PILLARS } from "@/lib/tools";
import { isStripeConfigured } from "@/lib/stripe";
import CheckoutButton from "@/components/CheckoutButton";
import { SpendButton, RefundButton } from "@/components/WalletButtons";

/**
 * Wallet — live credit balance, ledger, pack top-ups and tool spends.
 * Reads go through the session client (RLS: own rows only). Spends/refunds
 * are server actions calling apply_credit_transaction via the service role.
 * Pack purchases go through Stripe Checkout and are credited ONLY by the
 * webhook after payment is confirmed.
 */
export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const params = await searchParams;
  const stripeReady = isStripeConfigured();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let wallet: { balance: number; lifetime_earned: number; lifetime_spent: number } | null = null;
  let transactions: {
    id: string;
    kind: string;
    amount: number;
    balance_after: number;
    description: string;
    created_at: string;
  }[] = [];
  let loadError = false;

  if (user) {
    try {
      const [walletRes, txRes] = await Promise.all([
        supabase
          .from("credit_wallets")
          .select("balance, lifetime_earned, lifetime_spent")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("credit_transactions")
          .select("id, kind, amount, balance_after, description, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(25),
      ]);
      if (walletRes.error || txRes.error) loadError = true;
      wallet = walletRes.data;
      transactions = txRes.data ?? [];
    } catch {
      loadError = true;
    }
  }

  const balance = wallet?.balance ?? 0;
  // Double-refunds are safe: the refund reference is derived from the spend
  // transaction id, and the ledger's UNIQUE(kind, reference) makes a second
  // refund a no-op in apply_credit_transaction().

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-extrabold text-white">Credits wallet</h1>

      {params.checkout === "success" ? (
        <p className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Payment received — your credits land the moment Stripe confirms
          (usually seconds). Refresh if they haven&apos;t appeared yet.
        </p>
      ) : null}
      {loadError ? (
        <p className="mt-4 rounded-lg border border-dashed border-cyan-brand/40 bg-navy-800 px-4 py-3 text-sm text-white/60">
          We couldn&apos;t load your wallet just now. On a fresh deployment the
          database schema may not be applied yet — see supabase/schema.sql.
        </p>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-navy-800 p-6">
          <p className="text-sm text-white/50">Balance</p>
          <p className="mt-1 text-4xl font-extrabold text-cyan-bright">{balance}</p>
          <p className="text-xs text-white/40">credits available</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-navy-800 p-6">
          <p className="text-sm text-white/50">Lifetime earned</p>
          <p className="mt-1 text-4xl font-extrabold text-white">{wallet?.lifetime_earned ?? 0}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-navy-800 p-6">
          <p className="text-sm text-white/50">Lifetime spent</p>
          <p className="mt-1 text-4xl font-extrabold text-white">{wallet?.lifetime_spent ?? 0}</p>
        </div>
      </div>

      {/* Top up */}
      <h2 className="mt-10 text-xl font-bold text-white">Top up</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CREDIT_PACKS.map((pack) => (
          <div key={pack.id} className="rounded-xl border border-white/10 bg-navy-800 p-5 text-center">
            <p className="font-bold text-white">{pack.name}</p>
            <p className="mt-1 text-2xl font-extrabold text-cyan-bright">{pack.credits} credits</p>
            <p className="text-white/70">${pack.priceUsd}</p>
            <p className="text-xs text-white/40">{packPerCreditCents(pack)}</p>
            <div className="mt-4">
              <CheckoutButton
                stripeConfigured={stripeReady}
                request={{ kind: "pack", packId: pack.id, returnPath: "/wallet" }}
                label="Buy pack"
                className="w-full rounded-full border border-brand-orange px-4 py-2 font-semibold text-brand-orange hover:bg-brand-orange hover:text-white"
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/40">
        Credits are added only after Stripe confirms your payment — never for
        just clicking Buy. White Label members buy packs at 40% off retail.
      </p>

      {/* Spend */}
      <h2 className="mt-10 text-xl font-bold text-white">Spend credits</h2>
      <p className="mt-2 max-w-3xl text-sm text-white/50">
        The credit cost is always shown before you spend. If a run fails, its
        credits are refunded automatically (you can also refund a spend from
        the ledger below). Actual AI generation switches on when the provider
        APIs are connected — the spend/refund mechanics are fully live here.
      </p>
      {PILLARS.map((pillar) => (
        <div key={pillar} className="mt-6">
          <h3 className="text-sm font-bold uppercase tracking-widest text-cyan-bright">{pillar}</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((t) => t.pillar === pillar).map((tool) => (
              <div key={tool.id} className="flex flex-col rounded-xl border border-white/10 bg-navy-800 p-5">
                <h4 className="font-bold text-white">{tool.name}</h4>
                <p className="mt-1 flex-1 text-sm text-white/70">{tool.description}</p>
                <div className="mt-4">
                  <SpendButton toolId={tool.id} toolName={tool.name} credits={tool.credits} balance={balance} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Ledger */}
      <h2 className="mt-12 text-xl font-bold text-white">History</h2>
      {transactions.length === 0 ? (
        <p className="mt-3 text-sm text-white/50">
          No transactions yet — your welcome grant will appear here.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-navy-800 text-white/60">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">What</th>
                <th className="px-4 py-3 font-medium">Credits</th>
                <th className="px-4 py-3 font-medium">Balance</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-t border-white/5 bg-navy-900/50">
                  <td className="whitespace-nowrap px-4 py-3 text-white/50">
                    {new Date(tx.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-white/85">{tx.description}</td>
                  <td className={`px-4 py-3 font-semibold ${tx.amount >= 0 ? "text-emerald-400" : "text-brand-orange"}`}>
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                  </td>
                  <td className="px-4 py-3 text-white/70">{tx.balance_after}</td>
                  <td className="px-4 py-3">
                    {tx.kind === "spend" ? <RefundButton transactionId={tx.id} /> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
