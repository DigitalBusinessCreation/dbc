# DBC — Digital Business Creation (Production / Option B)

The real, deployable DBC SaaS for **digitalbusinesscreation.com**, hosted on
Marcela's Vercel account (team "Digital Business Creation") with Supabase as the
database/auth backend and Stripe for payments.

> **Status: build pass 2 complete.** Pass 1 (skeleton, pricing/tool data,
> Supabase schema with RLS, webhook stub) plus pass 2: Supabase Auth with
> route protection, live dashboard (projects CRUD + 35-task checklist),
> live wallet (balance/ledger reads, spend/refund server actions), Stripe
> Checkout Sessions for plans/packs/DFY, finished webhook handlers, and the
> real brand assets (Dex face, Marcela portrait, hero artwork). No keys are
> configured yet — checkout buttons render disabled with a note until the
> Stripe secret is set via secure entry. Not deployed. The Muse prototype
> artifact is untouched and remains the design/content reference.

## Architecture

```
Browser ──► Next.js (App Router, TypeScript) on Vercel
              ├─ /                landing (hero, pillars, 7 steps, pricing, DFY, FAQ)
              ├─ /login /signup   Supabase Auth (email + password)
              ├─ /dashboard       member projects + 35-task checklist  [live reads]
              ├─ /wallet          balance, ledger, packs, tool spends  [live reads]
              ├─ /ask-marcela     Marcela West agent page (preview)
              └─ /api/stripe/webhook   Stripe events → credits/plans   [finished]
                         │
              Supabase (Postgres + Auth, project "dbc")
              profiles · projects · credit_wallets · credit_transactions · subscriptions
              RLS: users only ever access their own rows (auth.uid())
                         │
              Stripe (live account "Digital Business Creation")
              Checkout → webhook confirms payment → wallet credited.
              Clicking "Buy" grants NOTHING until the webhook fires.
```

**Money/credits rules (non-negotiable):**
- Credits move only through the Postgres function `apply_credit_transaction`,
  which is atomic and idempotent on `(kind, reference)` — Stripe retries can
  never double-credit.
- Wallets and the ledger are **read-only for clients** (RLS); all writes are
  server-side (service role) or via the security-definer function.
- Paid credits/plans are granted **only** on confirmed Stripe events.

## Environment variables

Set in Vercel → Project → Settings → Environment Variables (and `.env.local`
for local dev — see `.env.example`). Real values are entered by Marcela via
secure flows only; never commit them.

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API | Public; RLS protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API | **Server-only.** Bypasses RLS — webhook/admin only |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys | Live secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Webhooks | `whsec_…` for the `/api/stripe/webhook` endpoint |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe → API keys | Public key |
| `NEXT_PUBLIC_APP_URL` | — | `https://digitalbusinesscreation.com` |

## Stripe catalog (live — already created)

All DBC products use tax code `txcd_10103001` (SaaS — business use),
tax exclusive. Live price IDs wired in `lib/pricing.ts`:

| Product | Monthly | Annual |
|---|---|---|
| Pro ($29 / $290) | `price_1UiNF6DgNwUwnYwlddxuxrYu` | `price_1UiOOvDgNwUwnYwlNuBq04jI` |
| Agency ($79 / $790) | `price_1UiNFEDgNwUwnYwlDaazgSJ8` | `price_1UiOOxDgNwUwnYwlYNWgryll` |
| White Label ($199 / $1,990) | `price_1UiOADDgNwUwnYwljHTLmUAX` | `price_1UiOOyDgNwUwnYwl3am9Xfsi` |
| Done-For-You Launch ($997 one-time) | `price_1UiOPJDgNwUwnYwlVKKEibT2` | — |

Credit packs (live price IDs wired in `lib/pricing.ts`, pass 2):
100cr/$7 · 300cr/$19 · 1,000cr/$49 · 3,500cr/$129. White Label members buy
packs at 40% off retail. (Live Payment Links from the prototype phase remain
active as a fallback sales channel.)

## Local development

```bash
npm install
cp .env.example .env.local   # fill in sandbox/test values
npm run dev
```

Apply the database schema: Supabase Dashboard → SQL Editor → run
`supabase/schema.sql` (creates tables, RLS policies, the new-user trigger,
and `apply_credit_transaction`).

## Remaining build / deploy checklist

**Build pass 1 — scaffold** ✅
- [x] Project skeleton, landing page, pricing/tool data (`lib/pricing.ts`,
      `lib/tools.ts`), Supabase schema with RLS + `apply_credit_transaction`
- [x] Stripe webhook stub with signature verification

**Build pass 2 — accounts, data & payments** ✅
- [x] Supabase Auth: `/signup`, `/login`, `/auth/callback`, sign-out action;
      `middleware.ts` protects `/dashboard`, `/wallet`, `/ask-marcela`
      (password reset page still TODO — see below)
- [x] Dashboard: projects CRUD (title + blueprint coach/creator/agency/
      other), 7-step navigation, 35-task checklist (`lib/steps.ts`),
      notes, progress — all RLS-scoped server reads/actions
- [x] Wallet: live balance + ledger reads; `spendCredits` / `refundCredits`
      server actions via the `apply_credit_transaction` RPC (service role,
      session-checked, idempotent); RPC execute revoked from anon/authenticated
- [x] Header: live credit-balance pill + sign-out for signed-in users;
      Dex face replaces the emoji tile; `app/icon.png` favicon
- [x] Checkout Sessions for plans (monthly/annual), packs and Done-For-You
      with the webhook metadata contract; buttons disabled with a clear
      note while `STRIPE_SECRET_KEY` is a placeholder
- [x] Webhook finished: `checkout.session.completed` (pack grants, customer
      link, subscription sync), `invoice.paid` (monthly plan credit grant +
      subscriptions sync), `customer.subscription.updated`,
      `customer.subscription.deleted` (downgrade to Starter)
- [x] Brand assets wired: Dex face (header, dashboard, Ask Marcela),
      Marcela portrait (Ask Marcela, face focal point), hero artwork
      (landing). Schema: projects use `blueprint`; refund accounting fixed
      (refunds don't inflate lifetime earned)

**Build pass 3 — first real compile** ✅ (2026-12-03)
- [x] `npm install` (133 packages), placeholder-only `.env.local` (gitignored)
- [x] `npx tsc --noEmit` clean; `npm run build` succeeds (Next 15.5, 11 routes)
- [x] Compile fixes: Stripe API pin → `2025-02-24.acacia` (installed stripe
      types); typed Supabase SSR cookie `setAll` in `lib/supabase/server.ts`
      and `middleware.ts`
- [x] Local git repo initialized; initial commit `18b7e97` (no remote, not pushed)

**Still to do — in order**
- [ ] **Keys via secure entry only** (never chat): Supabase project URL +
      anon key + service-role key; Stripe secret key + webhook secret —
      into Vercel env vars (and `.env.local` for local dev)
- [ ] Apply `supabase/schema.sql` to the "dbc" Supabase project
      (SQL Editor); confirm the signup trigger creates profile + wallet
- [ ] Register the Stripe webhook endpoint (sandbox first):
      `/api/stripe/webhook` for checkout.session.completed, invoice.paid,
      customer.subscription.updated, customer.subscription.deleted
- [ ] **Sandbox end-to-end test:** signup → 100 free credits → test pack
      purchase → webhook credits wallet → tool spend → refund; test plan
      subscribe → invoice.paid grant → cancel → downgrade
- [ ] Password reset page (`/forgot-password` + Supabase reset email flow)
- [ ] Push to GitHub repo under `DigitalBusinessCreation`
- [ ] Import into Vercel (team "Digital Business Creation"), set env vars
- [ ] Deploy preview → verify → promote to production
- [ ] Point GoDaddy DNS for `digitalbusinesscreation.com` at Vercel
      (records supplied by Vercel), confirm HTTPS
- [ ] Upgrade Vercel Hobby → **Pro ($20/mo) before selling publicly**
      (Hobby is non-commercial only)
- [ ] Terms of Service + Privacy Policy pages (required before public sales)
- [ ] Stripe Tax: add South Carolina registration once Marcela's SC Retail
      License is issued (no tax is collected anywhere until then)
- [ ] One small real purchase end-to-end; verify payout + credit grant
- [ ] Media pass: Marcela's intro video (fixed version) into the hero;
      true avatar MP4 into Ask Marcela when she uploads it

**Later phases**
- [ ] AI provider APIs → the 18 tools actually generate (images first,
      then video/avatars); Marcela West live avatar agent (voice + text)
      and Dex co-pilot behaviours
- [ ] White-label portal (agency branding, wholesale packs) — sold as a
      founding offer until this ships

## Conventions

- The name "Emma" is never used — that's SuperCool's agent. Ours are
  **Marcela West** (mentor) and **Dex** (co-pilot). Never call Dex a "Humanoid".
- Pricing source of truth: `lib/pricing.ts`. Tool costs: `lib/tools.ts`.
- Never ask Marcela for passwords/keys in chat — secure entry only.
