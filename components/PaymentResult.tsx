"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import { useRole } from "@/contexts/RoleContext";
import { getTokenFromCookies } from "@/lib/cookies";
import { getApiRequest } from "@/lib/apiFetch";
import { isPaymentReference, verifyPaymentResponse, formatVerifiedAmount, markAwaitingVerification, reconcileCheckout, type PaymentOutcome } from "@/lib/payments/journey";

type Result = PaymentOutcome | { kind: "loading" | "missing" | "signed-out" | "unavailable" };

export default function PaymentResult() {
  const reference = useSearchParams().get("payment_intent");
  const { isAuthenticated } = useRole();
  const { cartLoaded, removeFromCart } = useCart();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>({ kind: "loading" });

  useEffect(() => {
    // Do not retain Stripe's client secret or other redirect parameters in the address bar.
    const url = new URL(window.location.href);
    for (const key of Array.from(url.searchParams.keys())) {
      if (key !== "payment_intent" || !isPaymentReference(reference)) url.searchParams.delete(key);
    }
    if (url.toString() !== window.location.href) window.history.replaceState(window.history.state, "", url.toString());
    if (!isPaymentReference(reference)) {
      setResult({ kind: "missing" });
      return;
    }
    try { markAwaitingVerification(sessionStorage, reference); } catch {}
    const token = getTokenFromCookies();
    if (!token) {
      setResult({ kind: "signed-out" });
      return;
    }
    setResult({ kind: "loading" });
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      if (active) setResult({ kind: "unavailable" });
      controller.abort();
    }, 15000);
    getApiRequest("/api/payments/my-payments", token, { search: reference, limit: 10, provider: "stripe" }, controller.signal)
      .then((response) => {
        if (active && !controller.signal.aborted) setResult(verifyPaymentResponse(response, reference));
      })
      .catch(() => {
        if (active) setResult({ kind: "unavailable" });
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [reference, attempt, isAuthenticated]);

  useEffect(() => {
    if (!cartLoaded || (result.kind !== "success" && result.kind !== "failed") ||
        result.payment.transactionId !== reference) return;
    try {
      const itemId = reconcileCheckout(sessionStorage, result);
      if (itemId) removeFromCart(itemId);
    } catch {}
  }, [cartLoaded, result, reference, removeFromCart]);

  const verified = (result.kind === "success" || result.kind === "failed") && result.payment.transactionId === reference;
  const kind = verified ? result.kind : result.kind === "success" || result.kind === "failed" ? "loading" : result.kind;
  const amount = verified && result.kind === "success" ? formatVerifiedAmount(result.payment) : null;
  const messages = {
    loading: ["Checking your payment", "Please wait while we check your payment record."],
    missing: ["Payment reference unavailable", "We cannot identify a payment from this link. Check your payment history or contact us before paying again."],
    "signed-out": ["Sign in to check your payment", "Sign in to the account used at checkout to verify this payment."],
    unavailable: ["Payment status unavailable", "We could not check your payment. Please check again or contact us before attempting another payment."],
    pending: ["Payment awaiting confirmation", "Your payment has not yet been confirmed. Please check again. Do not pay again while the status is uncertain."],
    success: ["Payment confirmed", "Your payment is confirmed. Check your bookings and email for further details. Contact us if your confirmation has not arrived."],
    failed: ["Payment not successful", "Your payment record shows a failed payment. You can return to your basket to try again, or contact us for assistance."],
  } as const;

  return (
    <main className="min-h-[70vh] bg-gray-50 px-4 py-24 flex items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border bg-white p-6 sm:p-8 shadow-sm">
        <div role="status" aria-live="polite">
          <h1 className="text-2xl font-semibold text-gray-900">{messages[kind][0]}</h1>
          <p className="mt-3 text-gray-700">{messages[kind][1]}</p>
          {amount && <p className="mt-4 text-xl font-semibold">{amount}</p>}
          {isPaymentReference(reference) && <p className="mt-3 break-all text-sm text-gray-600">Reference: {reference}</p>}
        </div>
        <div className="mt-6 flex flex-col gap-3">
          {(kind === "pending" || kind === "unavailable") && <button type="button" onClick={() => setAttempt((n) => n + 1)} className="rounded-lg bg-blue-700 px-4 py-3 text-white">Check payment status again</button>}
          {kind === "signed-out" && <Link className="rounded-lg bg-blue-700 px-4 py-3 text-center text-white" href={`/login?redirect=${encodeURIComponent("/payment-success?payment_intent=" + reference)}`}>Sign in</Link>}
          {kind === "success" && <Link className="rounded-lg bg-blue-700 px-4 py-3 text-center text-white" href="/dashboard/bookings">View bookings</Link>}
          {kind === "failed" && <Link className="rounded-lg bg-blue-700 px-4 py-3 text-center text-white" href="/cart">Return to basket</Link>}
          <Link className="text-center text-blue-700 underline" href="/dashboard/payments">Payment history</Link>
          <Link className="text-center text-blue-700 underline" href="/contact">Contact us</Link>
        </div>
      </section>
    </main>
  );
}
