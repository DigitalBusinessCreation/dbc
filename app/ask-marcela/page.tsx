import Image from "next/image";

/**
 * Ask Marcela — Marcela West, the in-product business agent.
 * Marcela is centered, her face the focal point (portrait asset from her
 * media library, object-position set on her face). "Online" badge,
 * "Chat with Marcela" voice button, and the Marcela-mentors / Dex-builds
 * roles, mirroring the prototype preview.
 *
 * Live version (phase 4): a live VIDEO avatar of Marcela that visibly
 * listens (nods, eye contact), speaks answers aloud AND shows them as text
 * in a saved chat history. Members can talk or type. Powered by an AI model
 * API grounded in Marcela's 7-step framework. No fake chat in the meantime —
 * the page states plainly that live conversations arrive with the full
 * launch. (When Marcela uploads the true avatar MP4, it replaces the
 * portrait <Image> below in the same centered card.)
 */
export default function AskMarcelaPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 text-center">
      <div className="relative mx-auto max-w-md rounded-3xl border border-white/10 bg-navy-800 p-8">
        <span className="absolute right-5 top-5 z-10 flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-emerald-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Online
        </span>
        <div className="relative mx-auto aspect-[4/5] w-full overflow-hidden rounded-2xl">
          <Image
            src="/brand/marcela-portrait.png"
            alt="Marcela West — your AI business mentor inside DBC"
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover object-[50%_22%]"
            priority
          />
          {/* Dex is building — floating badge, as on the prototype page */}
          <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-navy-950/85 py-1 pl-1 pr-3 text-xs font-semibold text-white">
            <Image
              src="/brand/dex-face.png"
              alt=""
              width={22}
              height={22}
              className="rounded-full border border-brand-orange/70"
            />
            Dex is building
          </span>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold text-white">Marcela West</h1>
        <p className="mt-2 text-white/70">
          Say what you need. Dex gets it done on your screen while we talk.
        </p>
        <button className="mt-6 w-full rounded-full bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orangeLight">
          🎙 Chat with Marcela
        </button>
        <p className="mt-4 text-xs text-white/40">
          Preview — live conversations with Marcela arrive with DBC&apos;s full launch.
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-2xl gap-4 text-left sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-navy-800 p-5">
          <h2 className="font-bold text-white">Marcela mentors</h2>
          <p className="mt-1 text-sm text-white/60">
            Offers, pricing, marketing, launching — the business side, grounded in
            the 7-step framework.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-navy-800 p-5">
          <h2 className="flex items-center gap-2 font-bold text-white">
            <Image
              src="/brand/dex-face.png"
              alt="Dex, the DBC co-pilot"
              width={24}
              height={24}
              className="rounded-md border border-brand-orange/70"
            />
            Dex builds
          </h2>
          <p className="mt-1 text-sm text-white/60">
            Your co-pilot runs the tools, tracks your steps, and shows the credit
            cost before anything is spent.
          </p>
        </div>
      </div>
    </div>
  );
}
