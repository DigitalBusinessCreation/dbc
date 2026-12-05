/**
 * DBC pricing — single source of truth for the production app.
 *
 * Prices mirror the live Stripe catalog in the "Digital Business Creation"
 * account (tax code txcd_10103001, SaaS — business use; tax exclusive).
 * Stripe price IDs are LIVE ids. Sandbox equivalents live in the Stripe
 * dashboard and should be swapped via env-specific config when testing.
 */

export interface Plan {
  id: "starter" | "pro" | "agency" | "white_label";
  name: string;
  monthlyUsd: number | null; // null = free
  annualUsd: number | null;
  creditsPerMonth: number;
  stripePriceIdMonthly?: string;
  stripePriceIdAnnual?: string;
  stripePriceIdMonthlySandbox?: string;
  stripePriceIdAnnualSandbox?: string;
  blurb: string;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    monthlyUsd: 0,
    annualUsd: 0,
    creditsPerMonth: 0, // no free generation credits (decided 2026-12-03: the business does not subsidize provider costs)
    blurb: "Start building your first digital business — free.",
    features: ["Free forever — no card required", "7-step guided system", "1 project", "All 18 tools — credits only when you generate"],
  },
  {
    id: "pro",
    name: "Pro",
    monthlyUsd: 29,
    annualUsd: 290,
    creditsPerMonth: 300,
    stripePriceIdMonthly: "price_1UiNF6DgNwUwnYwlddxuxrYu",
    stripePriceIdAnnual: "price_1UiOOvDgNwUwnYwlNuBq04jI",
    stripePriceIdMonthlySandbox: "price_1UiNAED8gtuL4kD6BR7Rxsw5",
    stripePriceIdAnnualSandbox: "price_1UiOOoD8gtuL4kD6qbyJk2OL",
    blurb: "For coaches and creators launching and selling.",
    features: ["300 credits / month", "Unlimited projects", "All 18 DBC tools", "Ask Marcela agent (arrives with the AI launch)"],
  },
  {
    id: "agency",
    name: "Agency",
    monthlyUsd: 79,
    annualUsd: 790,
    creditsPerMonth: 1000,
    stripePriceIdMonthly: "price_1UiNFEDgNwUwnYwlDaazgSJ8",
    stripePriceIdAnnual: "price_1UiOOxDgNwUwnYwlYNWgryll",
    stripePriceIdMonthlySandbox: "price_1UiNAaD8gtuL4kD6crQe94Mx",
    stripePriceIdAnnualSandbox: "price_1UiOOtD8gtuL4kD6oEvvlMR5",
    blurb: "For agencies building businesses for clients (DBC-branded).",
    features: ["1,000 credits / month", "Client projects", "All 18 DBC tools", "Priority support"],
  },
  {
    id: "white_label",
    name: "White Label",
    monthlyUsd: 199,
    annualUsd: 1990,
    creditsPerMonth: 2500,
    stripePriceIdMonthly: "price_1UiOADDgNwUwnYwljHTLmUAX",
    stripePriceIdAnnual: "price_1UiOOyDgNwUwnYwl3am9Xfsi",
    stripePriceIdMonthlySandbox: "price_1UiO8OD8gtuL4kD66nwECqPD",
    stripePriceIdAnnualSandbox: "price_1UiOOvD8gtuL4kD66zGtMdW0",
    blurb: "Your own branding, your own clients. Founding offer — rate locked.",
    features: [
      "2,500 credits / month",
      "Your logo & colors (ships with full live release)",
      "Wholesale credit packs — 40% off retail",
      "Full Agency access immediately",
    ],
  },
];

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  /** Live Stripe price id (Digital Business Creation account). */
  stripePriceId: string;
  /** Sandbox (test mode) Stripe price id. */
  stripePriceIdSandbox: string;
}

export const CREDIT_PACKS: CreditPack[] = [
  { id: "starter_pack", name: "Starter Pack", credits: 100, priceUsd: 7, stripePriceId: "price_1UiNGEDgNwUwnYwlb8gPMGxI", stripePriceIdSandbox: "price_1UiNAhD8gtuL4kD65t1tDP0b" },
  { id: "creator_pack", name: "Creator Pack", credits: 300, priceUsd: 19, stripePriceId: "price_1UiNGODgNwUwnYwl9IbwgEj8", stripePriceIdSandbox: "price_1UiNApD8gtuL4kD6xL5ovfBP" },
  { id: "studio_pack", name: "Studio Pack", credits: 1000, priceUsd: 49, stripePriceId: "price_1UiNGRDgNwUwnYwlqx8Sp0Yp", stripePriceIdSandbox: "price_1UiNB0D8gtuL4kD6Jw26feWU" },
  { id: "agency_pack", name: "Agency Pack", credits: 3500, priceUsd: 129, stripePriceId: "price_1UiNGfDgNwUwnYwlW9XwJz0F", stripePriceIdSandbox: "price_1UiNB8D8gtuL4kD6H9YBMa8C" },
];

/**
 * Plain-language money equivalents for credits, so members who don't think
 * in "credits" can see real dollars. Reference rate: the Starter Pack
 * ($7 / 100 credits = 7c per credit). Bigger packs make each credit cheaper
 * (Creator ~6.3c, Studio ~4.9c, Agency ~3.7c), and plan credits are included
 * in the subscription — so these equivalents are "at most" guide numbers.
 */
export const CREDIT_REFERENCE_CENTS = 7;

export function creditApprox(credits: number): string {
  const cents = Math.round(credits * CREDIT_REFERENCE_CENTS);
  if (cents < 100) return `\u2248 ${cents}\u00A2`;
  return `\u2248 $${(cents / 100).toFixed(2)}`;
}

export function packPerCreditCents(pack: CreditPack): string {
  const cents = (pack.priceUsd / pack.credits) * 100;
  return `${cents.toFixed(1)}\u00A2 per credit`;
}

/** Resolve a plan + billing interval from a Stripe price id (webhook use). */
export function planFromPriceId(
  priceId: string | undefined | null
): { plan: Plan; interval: "month" | "year" } | null {
  if (!priceId) return null;
  for (const plan of PLANS) {
    if (plan.stripePriceIdMonthly === priceId || plan.stripePriceIdMonthlySandbox === priceId) return { plan, interval: "month" };
    if (plan.stripePriceIdAnnual === priceId || plan.stripePriceIdAnnualSandbox === priceId) return { plan, interval: "year" };
  }
  return null;
}

export function packFromPriceId(priceId: string | undefined | null): CreditPack | null {
  if (!priceId) return null;
  return CREDIT_PACKS.find((p) => p.stripePriceId === priceId || p.stripePriceIdSandbox === priceId) ?? null;
}

/**
 * Stripe mode follows the secret key in env: an sk_test_ key means every
 * checkout must use the SANDBOX price ids (a test key cannot see live
 * prices), and vice versa. Swapping the key swaps the catalog automatically.
 */
export function stripeTestMode(): boolean {
  return (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_");
}

export function planPriceId(plan: Plan, interval: "month" | "year"): string | undefined {
  if (stripeTestMode()) {
    return interval === "year" ? plan.stripePriceIdAnnualSandbox : plan.stripePriceIdMonthlySandbox;
  }
  return interval === "year" ? plan.stripePriceIdAnnual : plan.stripePriceIdMonthly;
}

export function packPriceId(pack: CreditPack): string {
  return stripeTestMode() ? pack.stripePriceIdSandbox : pack.stripePriceId;
}

export function dfyPriceId(): string {
  return stripeTestMode() ? DONE_FOR_YOU.stripePriceIdSandbox : DONE_FOR_YOU.stripePriceId;
}

/** White-label agencies buy packs at 40% off retail. */
export const WHITE_LABEL_PACK_DISCOUNT = 0.4;

export const DONE_FOR_YOU = {
  name: "DBC Done-For-You Launch",
  priceUsd: 997,
  stripePriceId: "price_1UiOPJDgNwUwnYwlVKKEibT2",
  stripePriceIdSandbox: "price_1UiOPID8gtuL4kD69CbBEusV",
  deliverables: [
    "Full 7-step build done for you (offer & product setup, brand kit)",
    "Sales page + copy, lead capture page",
    "Email launch sequence + 30-day content calendar",
    "Kickoff call · delivery within 7 business days of kickoff",
    "One revision round · 3 months of DBC Pro included",
  ],
};
