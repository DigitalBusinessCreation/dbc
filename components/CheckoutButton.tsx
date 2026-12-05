"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createCheckoutSession,
  type CheckoutRequest,
} from "@/app/checkout/actions";

/**
 * Buy button → creates a Stripe Checkout Session (server action) and sends
 * the user to Stripe's hosted checkout. Grants nothing by itself; the
 * webhook fulfils after payment is confirmed.
 *
 * When Stripe keys are still placeholders (stripeConfigured=false), the
 * button is disabled with a clear note instead of failing silently.
 */
export default function CheckoutButton({
  request,
  label,
  className,
  stripeConfigured,
}: {
  request: CheckoutRequest;
  label: string;
  className?: string;
  stripeConfigured: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!stripeConfigured) {
    return (
      <div>
        <button
          disabled
          className={`${className ?? ""} cursor-not-allowed opacity-50`}
          title="Checkout opens once Stripe is connected through the secure setup"
        >
          {label}
        </button>
        <p className="mt-2 text-center text-xs text-white/40">
          Checkout opens once Stripe is connected (secure setup pending).
        </p>
      </div>
    );
  }

  function onClick() {
    setError(null);
    startTransition(async () => {
      const result = await createCheckoutSession(request);
      if ("url" in result) {
        window.location.href = result.url;
      } else if (result.error === "sign_in_required") {
        router.push("/login?next=/#pricing");
      } else {
        setError("Something went wrong starting checkout. Please try again.");
      }
    });
  }

  return (
    <div>
      <button onClick={onClick} disabled={isPending} className={className}>
        {isPending ? "Opening secure checkout…" : label}
      </button>
      {error ? <p className="mt-2 text-center text-xs text-red-300">{error}</p> : null}
    </div>
  );
}
