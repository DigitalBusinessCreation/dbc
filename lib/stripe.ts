import Stripe from "stripe";

/**
 * Server-side Stripe client.
 * STRIPE_SECRET_KEY must be set in Vercel env (live key entered by Marcela
 * through the secure flow — never committed, never in chat).
 */
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_live_placeholder", {
  // Pin the API version so webhook payloads stay predictable.
  // 2025-03-31.basil is the minimum that supports Managed Payments, which is
  // enabled on Marcela's Stripe accounts; the installed SDK's type union
  // predates it, so the version string is cast.
  apiVersion: "2025-03-31.basil" as unknown as "2025-02-24.acacia",
  typescript: true,
});

/** True once a real (non-placeholder) Stripe secret key is configured. */
export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY;
  return Boolean(key) && !key!.includes("placeholder");
}

/** Canonical app origin for checkout success/cancel URLs. */
export function appUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  // Vercel provides the production domain automatically — use it so a
  // missing env var can never send a paying customer to localhost.
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd}`;
  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
