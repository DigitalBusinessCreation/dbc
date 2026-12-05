import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";

/**
 * Site header — Dex face icon + DBC wordmark (the agreed logo system).
 * Server component: shows the signed-in user's live credit balance pill
 * (read from credit_wallets under RLS) and a sign-out action; visitors see
 * Log in / Start building instead.
 */
export default async function Header() {
  let user: { id: string } | null = null;
  let balance: number | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
    if (user) {
      const { data } = await supabase
        .from("credit_wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();
      balance = data?.balance ?? null;
    }
  } catch {
    // Supabase not configured yet (placeholder env) — render the public header.
    user = null;
    balance = null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/brand/dex-face.png"
            alt="Dex, the DBC co-pilot"
            width={36}
            height={36}
            className="rounded-lg border border-brand-orange/70 shadow-[0_0_14px_rgba(34,184,240,0.45)]"
          />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-wide text-white">
              DBC
            </span>
            <span className="hidden text-[11px] uppercase tracking-widest text-cyan-bright sm:block">
              Digital Business Creation
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          <Link href="/#steps" className="hidden text-white/80 hover:text-white md:inline">
            The 7 Steps
          </Link>
          <Link href="/#pricing" className="hidden text-white/80 hover:text-white md:inline">
            Pricing
          </Link>
          <Link href="/ask-marcela" className="text-white/80 hover:text-white">
            Ask Marcela
          </Link>
          <Link href="/wallet" className="hidden text-white/80 hover:text-white sm:inline">
            Wallet
          </Link>
          {user ? (
            <>
              <span className="rounded-full border border-cyan-brand/50 px-3 py-1 text-xs font-semibold text-cyan-bright">
                {balance !== null ? `${balance} credits` : "— credits"}
              </span>
              <Link
                href="/dashboard"
                className="rounded-full bg-brand-orange px-4 py-2 font-semibold text-white hover:bg-brand-orangeLight"
              >
                Dashboard
              </Link>
              <form action={signOut}>
                <button type="submit" className="text-white/60 hover:text-white">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-white/80 hover:text-white">
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-brand-orange px-4 py-2 font-semibold text-white hover:bg-brand-orangeLight"
              >
                Start building
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
