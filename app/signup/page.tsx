import Link from "next/link";
import { signUp } from "@/app/auth/actions";

/**
 * Sign up — creates the Supabase Auth user; the handle_new_user trigger
 * (supabase/schema.sql) creates their profile and a wallet at 0 credits.
 * No free generation credits (decided 2026-12-03).
 */
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-white/10 bg-navy-800 p-8">
        <h1 className="text-2xl font-extrabold text-white">Start building — free</h1>
        <p className="mt-1 text-sm text-white/60">
          Your Starter account is <strong className="text-cyan-bright">free forever</strong> —
          the full 7-step system and all 18 DBC tools. You only buy credits when
          you want Dex to generate something for you.
        </p>

        {params.error ? (
          <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">
            {params.error}
          </p>
        ) : null}

        <form action={signUp} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-white/80">Your name</span>
            <input
              name="display_name"
              type="text"
              autoComplete="name"
              className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
              placeholder="e.g. Alex Rivera"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-white/80">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
              placeholder="you@example.com"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-white/80">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
              placeholder="At least 8 characters"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-full bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orangeLight"
          >
            Create my free account
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-white/50">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-cyan-bright underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
