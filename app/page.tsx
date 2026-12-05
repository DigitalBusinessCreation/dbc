import Link from "next/link";
import { PLANS, CREDIT_PACKS, DONE_FOR_YOU, creditApprox, packPerCreditCents } from "@/lib/pricing";
import { PILLARS, STEPS, TOOLS } from "@/lib/tools";
import { isStripeConfigured } from "@/lib/stripe";
import CheckoutButton from "@/components/CheckoutButton";
import HeroVideo from "@/components/HeroVideo";

/**
 * DBC landing page — mirrors the Muse prototype:
 * hero · 7 pillars · 7-step system · tools & credit costs · pricing
 * (monthly/annual data in lib/pricing.ts) · credit packs · Done-For-You · FAQ.
 *
 * Pricing/pack/DFY buttons create Stripe Checkout Sessions via the server
 * action in app/checkout/actions.ts (fulfilled only by the webhook). While
 * Stripe env is a placeholder, CheckoutButton renders disabled with a note.
 *
 * TODO (media pass): swap the hero artwork for Marcela's intro video
 * (dbc-intro.mp4, fixed version) when the asset is added to /public.
 */
export default function HomePage() {
  const stripeReady = isStripeConfigured();
  return (
    <div className="bg-navy-950">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 text-center sm:pt-24">
        <p className="mb-4 inline-block rounded-full border border-cyan-brand/40 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-bright">
          For coaches &amp; creators
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-6xl">
          Delegate a task to AI — and finally{" "}
          <span className="text-brand-orange">launch the thing.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-white/70">
          I&apos;m Marcela West, your favorite AI agent. DBC walks you step by step
          from idea to launched digital business — while Dex, your DBC co-pilot,
          does the building with you.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="rounded-full bg-brand-orange px-7 py-3 font-semibold text-white hover:bg-brand-orangeLight"
          >
            Start building — it&apos;s free →
          </Link>
          <Link
            href="/ask-marcela"
            className="rounded-full border border-cyan-brand/60 px-7 py-3 font-semibold text-cyan-bright hover:bg-navy-800"
          >
            Ask Marcela
          </Link>
        </div>
        {/* Hero: Marcela's intro video (verified corrected version —
            "Contacts" spelled correctly), corrected banner as poster,
            with a "Watch with sound" button (HeroVideo component). */}
        <HeroVideo />
      </section>

      {/* ── 7 pillars ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-white">
          Everything your business needs, in one place
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {PILLARS.map((pillar) => (
            <div
              key={pillar}
              className="rounded-xl border border-white/10 bg-navy-800 px-3 py-5 text-center font-semibold text-cyan-bright"
            >
              {pillar}
            </div>
          ))}
        </div>
      </section>

      {/* ── 7-step system ────────────────────────────────────────────────── */}
      <section id="steps" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-white">
          The 7-step system — 35 bite-size tasks
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n} className="rounded-xl border border-white/10 bg-navy-800 p-5">
              <p className="text-sm font-bold uppercase tracking-widest text-brand-orange">
                Step {step.n}
              </p>
              <h3 className="mt-1 text-xl font-bold text-white">{step.name}</h3>
              <p className="mt-2 text-sm text-white/70">{step.summary}</p>
            </div>
          ))}
          <div className="flex items-center justify-center rounded-xl border border-dashed border-cyan-brand/40 p-5 text-center text-cyan-bright">
            Your progress is saved per project in your dashboard.
          </div>
        </div>
      </section>

      {/* ── Tools & credit costs ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-white">
          18 tools. The credit cost is always shown before you spend.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-white/60">
          New to credits? Think of them as DBC coins for AI work. At the Starter
          Pack price, <strong className="text-white">1 credit = 7¢</strong> — so
          7 credits ≈ 49¢, and the dollar guide beside each tool uses that rate.
          Bigger packs make every credit cheaper (down to ≈ 3.7¢ each).
          Generation itself switches on with the AI launch (see the founding note
          under Pricing) — the costs shown here are final and will not change.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <div key={tool.name} className="rounded-xl border border-white/10 bg-navy-800 p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-cyan-bright">
                {tool.pillar}
              </p>
              <h3 className="mt-1 font-bold text-white">{tool.name}</h3>
              <p className="mt-1 text-sm text-white/70">{tool.description}</p>
              <p className="mt-3 text-sm font-semibold text-brand-orange">
                {tool.credits} credits <span className="font-normal text-white/50">({creditApprox(tool.credits)})</span>
              </p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-white/50">
          Don&apos;t see what you need? <Link className="text-cyan-bright underline" href="/ask-marcela">Ask Marcela</Link> — or tell Dex in your own words.
        </p>
      </section>

      {/* ── Pricing ──────────────────────────────────────────────────────── */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-white">Pricing</h2>
        <p className="mt-2 text-center text-sm text-white/60">
          Annual = 2 months free. Sales tax calculated by Stripe where it applies.
          Credits and plan access are added only after Stripe confirms payment.
        </p>
        {/* Founding honesty note — option A, chosen by Marcela 2026-12-04.
            Keep this until AI generation actually switches on. */}
        <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-brand-orange/50 bg-brand-orange/10 px-5 py-4 text-left text-sm text-white/85">
          <p className="font-bold text-brand-orange">Founding members — please read before you buy</p>
          <p className="mt-1">
            DBC is in its founding launch. Live today: the full 7-step business-building
            system, your dashboard and projects, the credits wallet, and Dex guiding you
            step by step. <strong>AI generation — Dex creating videos, images, pages and
            copy inside the 18 tools — switches on with our AI launch (target: late
            January 2027)</strong>, built on world-class AI engines working quietly
            under the hood — all you will ever see is DBC and Dex.
            Credits you buy now are banked in your wallet and never expire, and founding
            prices are locked in for founding members. If you&apos;d rather wait until
            generation is live, join free as a Starter member and we&apos;ll email you at launch.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => (
            <div key={plan.id} className="flex flex-col rounded-xl border border-white/10 bg-navy-800 p-6">
              <h3 className="text-lg font-bold text-white">{plan.name}</h3>
              <p className="mt-1 text-sm text-white/60">{plan.blurb}</p>
              <p className="mt-4 text-3xl font-extrabold text-white">
                {plan.monthlyUsd === 0 ? "Free" : `$${plan.monthlyUsd}`}
                {plan.monthlyUsd ? <span className="text-sm font-normal text-white/50"> /mo</span> : null}
              </p>
              {plan.annualUsd ? (
                <p className="text-sm text-cyan-bright">or ${plan.annualUsd}/yr — 2 months free</p>
              ) : null}
              <ul className="mt-4 flex-1 space-y-2 text-sm text-white/75">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              {plan.monthlyUsd === 0 ? (
                <Link
                  href="/signup"
                  className="mt-6 rounded-full bg-brand-orange px-4 py-2 text-center font-semibold text-white hover:bg-brand-orangeLight"
                >
                  Start free
                </Link>
              ) : (
                <div className="mt-6 space-y-2">
                  <CheckoutButton
                    stripeConfigured={stripeReady}
                    request={{ kind: "plan", planId: plan.id, interval: "month", returnPath: "/#pricing" }}
                    label={`Get ${plan.name} — $${plan.monthlyUsd}/mo`}
                    className="w-full rounded-full bg-brand-orange px-4 py-2 font-semibold text-white hover:bg-brand-orangeLight"
                  />
                  {plan.annualUsd ? (
                    <CheckoutButton
                      stripeConfigured={stripeReady}
                      request={{ kind: "plan", planId: plan.id, interval: "year", returnPath: "/#pricing" }}
                      label={`or $${plan.annualUsd}/yr — 2 months free`}
                      className="w-full rounded-full border border-cyan-brand/60 px-4 py-2 font-semibold text-cyan-bright hover:bg-navy-900"
                    />
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Credit packs */}
        <h3 className="mt-14 text-center text-xl font-bold text-white">Credit packs</h3>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREDIT_PACKS.map((pack) => (
            <div key={pack.id} className="rounded-xl border border-white/10 bg-navy-800 p-5 text-center">
              <p className="font-bold text-white">{pack.name}</p>
              <p className="mt-1 text-2xl font-extrabold text-cyan-bright">{pack.credits} credits</p>
              <p className="text-white/70">${pack.priceUsd}</p>
              <p className="text-xs text-white/40">{packPerCreditCents(pack)}</p>
              <div className="mt-4">
                <CheckoutButton
                  stripeConfigured={stripeReady}
                  request={{ kind: "pack", packId: pack.id, returnPath: "/#pricing" }}
                  label="Buy pack"
                  className="w-full rounded-full border border-brand-orange px-4 py-2 font-semibold text-brand-orange hover:bg-brand-orange hover:text-white"
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-white/40">
          White Label members buy packs at 40% off retail.
        </p>
      </section>

      {/* ── Done-For-You ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="rounded-2xl border border-brand-orange/40 bg-navy-800 p-8 text-center">
          <h2 className="text-2xl font-bold text-white">Want it done for you?</h2>
          <p className="mt-2 text-white/70">
            {DONE_FOR_YOU.name} — <span className="font-bold text-brand-orange">${DONE_FOR_YOU.priceUsd} one-time</span>
          </p>
          <ul className="mx-auto mt-5 max-w-xl space-y-2 text-left text-sm text-white/80">
            {DONE_FOR_YOU.deliverables.map((d) => (
              <li key={d}>✓ {d}</li>
            ))}
          </ul>
          <div className="mt-7 flex justify-center">
            <CheckoutButton
              stripeConfigured={stripeReady}
              request={{ kind: "dfy", returnPath: "/#pricing" }}
              label="Start my Done-For-You Launch"
              className="rounded-full bg-brand-orange px-7 py-3 font-semibold text-white hover:bg-brand-orangeLight"
            />
          </div>
          <p className="mt-3 text-xs text-white/40">
            Checkout is hosted by Stripe. Your build starts after payment is confirmed.
          </p>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold text-white">Questions</h2>
        <div className="mt-8 space-y-4 text-left">
          {[
            ["What is DBC?", "Digital Business Creation is a step-by-step SaaS that takes you from idea to launched digital business in 7 steps, with AI tools and an AI co-pilot (Dex) doing the heavy lifting, and Marcela West coaching the business side."],
            ["How do credits work?", "Credits are DBC coins for AI work. Every tool shows its credit cost — and a dollar guide — before you run it. At the Starter Pack price 1 credit = 7¢ (7 credits ≈ 49¢); bigger packs make each credit cheaper, down to about 3.7¢. Plans include monthly credits, and you can top up with credit packs any time. Credits are added only after Stripe confirms your payment."],
            ["Who is Dex?", "Dex is the DBC co-pilot — the friendly robot who greets you, guides your current step, runs the tools, and celebrates your launch. Business questions go to Marcela."],
            ["Can agencies resell DBC?", "Yes. Agency ($79/mo) resells services under the DBC brand; White Label ($199/mo) adds your own branding and wholesale credit packs at 40% off."],
            ["What is the Done-For-You Launch?", "For $997 one-time, we build your whole 7-step launch for you — offer, brand, sales page, lead capture, email sequence and a 30-day content calendar — delivered within 7 business days of your kickoff call."],
          ].map(([q, a]) => (
            <details key={q} className="rounded-xl border border-white/10 bg-navy-800 p-5">
              <summary className="cursor-pointer font-semibold text-white">{q}</summary>
              <p className="mt-2 text-sm text-white/70">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
