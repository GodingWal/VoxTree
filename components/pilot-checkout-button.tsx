"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Pilot checkout entry point for invited founding families.
 *
 * POSTs { plan: "pilot" } to /api/stripe/checkout, which creates a
 * Stripe Checkout session for the pilot price ($29.99/month, decided
 * Oct 29, 2026; STRIPE_PILOT_PRICE_ID). Checkout requires a signed-in
 * account — the route returns 401 otherwise — so unauthenticated
 * visitors get a sign-in prompt here instead of a dead end. Joining
 * the waitlist above remains free and is not a purchase; this button
 * is for families who have been invited and already have an account.
 *
 * Stripe is in TEST mode until launch sign-off (test keys + test
 * price ID only — see .env.local.example); no live charges.
 */
export function PilotCheckoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pilot", billing: "monthly" }),
      });
      const data = (await res.json().catch(() => null)) as
        | { url?: string; error?: string }
        | null;
      if (res.status === 401) {
        setError(
          "Pilot checkout needs an account first. If you've been invited, sign in (or create your account from your invitation email), then come back here."
        );
      } else if (data?.error) {
        setError(data.error);
      } else if (data?.url) {
        window.location.assign(data.url);
      } else {
        setError("An unexpected error occurred. Please try again later.");
      }
    } catch {
      setError("An unexpected error occurred. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: 20 }}>
      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "13px 22px",
          borderRadius: 999,
          background: "transparent",
          color: "var(--paper)",
          border: "1px solid var(--ink-3)",
          fontWeight: 700,
          fontSize: 14,
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Redirecting to checkout…
          </>
        ) : (
          "Already invited? Start pilot checkout — $29.99/month"
        )}
      </button>
      {error && (
        <p
          role="alert"
          style={{
            margin: "12px 0 0",
            color: "var(--rose)",
            fontSize: 13,
            lineHeight: 1.6,
            maxWidth: 560,
          }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
