import Link from "next/link";
import { signIn } from "@/app/auth/actions";

/**
 * Login — email + password (Supabase Auth).
 * Middleware sends unauthenticated visitors here from /dashboard, /wallet
 * and /ask-marcela, with ?next= pointing back to where they were headed.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-white/10 bg-navy-800 p-8">
        <h1 className="text-2xl font-extrabold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-white/60">
          Log in to your DBC dashboard — Dex kept your place.
        </p>

        {params.error ? (
          <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">
            {params.error === "auth_callback_failed"
              ? "That sign-in link didn't work. Please log in below."
              : params.error === "missing_fields"
                ? "Please enter your email and password."
                : params.error}
          </p>
        ) : null}
        {params.message === "check_email" ? (
          <p className="mt-4 rounded-lg border border-cyan-brand/40 bg-cyan-brand/10 px-4 py-2 text-sm text-cyan-bright">
            Account created — check your email and click the confirmation link
            to finish signing up. Your free Starter account is waiting.
          </p>
        ) : null}

        <form action={signIn} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={params.next ?? "/dashboard"} />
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
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-white/15 bg-navy-900 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-cyan-brand focus:outline-none"
              placeholder="••••••••"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-full bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orangeLight"
          >
            Log in
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-white/50">
          New to DBC?{" "}
          <Link href="/signup" className="font-semibold text-cyan-bright underline">
            Create your free account
          </Link>
        </p>
      </div>
    </div>
  );
}
