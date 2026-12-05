"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hero video: silent autoplay loop (dbc-intro.mp4, no audio track) with the
 * corrected banner as poster, plus a "Watch with sound" button that opens
 * the full intro (dbc-intro-sound.mp4, with Marcela's voice) in a modal.
 */
export default function HeroVideo() {
  const [open, setOpen] = useState(false);
  const soundRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (open) {
      soundRef.current?.play().catch(() => {});
    }
  }, [open ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto mt-12 max-w-3xl">
      <div className="relative overflow-hidden rounded-2xl border border-white/10">
        <video
          src="/brand/dbc-intro.mp4"
          poster="/brand/dbc-hero.png"
          autoPlay
          muted
          loop
          playsInline
          className="h-auto w-full"
          aria-label="Marcela West with Dex, the DBC co-pilot, and the seven DBC pillars"
        />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute bottom-4 right-4 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-black/40 hover:bg-brand-orangeLight"
        >
          🔊 Watch with sound
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="DBC intro video with sound"
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-navy-950"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              ref={soundRef}
              src="/brand/dbc-intro-sound.mp4"
              poster="/brand/dbc-hero.png"
              controls
              playsInline
              className="h-auto w-full"
            />
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-sm text-slate-300">
                Marcela West — “Delegate a task to A.I. and finally launch the thing.”
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-white/25 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Close ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
