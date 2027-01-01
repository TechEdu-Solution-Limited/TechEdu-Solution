// /components/StripePaymentForm.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { loadStripe } from "@stripe/stripe-js/pure";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  CreditCard,
  Lock,
  AlertCircle,
  CheckCircle,
  Shield,
  Zap,
  X,
  ChevronRight,
} from "lucide-react";
import { safeConsole } from "@/lib/console";
import { classifyIntent, markAwaitingVerification } from "@/lib/payments/journey";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE;
const stripeAccountId = process.env.NEXT_PUBLIC_STRIPE_ACCOUNT_ID;

if (!stripePublishableKey)
  safeConsole.error("NEXT_PUBLIC_STRIPE_PUBLISHABLE is not set");
if (stripePublishableKey && !stripePublishableKey.startsWith("pk_")) {
  safeConsole.error(
    "Invalid Stripe publishable key format:",
    stripePublishableKey.substring(0, 20) + "…"
  );
}

console.log("🔍 [StripePaymentForm] Stripe Configuration:", {
  publishableKey: stripePublishableKey
    ? `${stripePublishableKey.slice(0, 20)}...`
    : "undefined",
  stripeAccountId: stripeAccountId || "undefined",
  isTestMode: stripePublishableKey?.startsWith("pk_test_"),
  hasAccountId: !!stripeAccountId,
});

const ZERO_DECIMAL = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);
const toMajor = (minor: number, currency: string) =>
  ZERO_DECIMAL.has((currency || "USD").toUpperCase()) ? minor : minor / 100;

/* ================= Inner PaymentForm ================= */

interface PaymentFormProps {
  clientSecret: string;
  mode?: "payment" | "setup" | "auto";
  amount?: number; // required if mode="payment"
  currency?: string; // required if mode="payment"
  onSuccess: () => void;
  onSetupSuccess?: (setupIntentId: string) => void;
  onError: (error: string) => void;
  onClose?: () => void;
  productName?: string;
  bookingId?: string | null;
  /** NEW: should this component redirect after a successful PaymentIntent? */
  redirectOnSuccess?: boolean;
  /** NEW: auto-run SetupIntent when in chained billing flow (intentType="both") */
  autoSubmitSetup?: boolean;
}

function PaymentForm({
  clientSecret,
  mode = "auto",
  amount,
  currency,
  onSuccess,
  onSetupSuccess,
  onError,
  onClose,
  productName = "Course",
  bookingId,
  redirectOnSuccess = true,
  autoSubmitSetup = false,
}: PaymentFormProps) {
  const inferredIsPayment = clientSecret?.startsWith("pi_");
  const inferredIsSetup = clientSecret?.startsWith("seti_");
  const isPayment =
    mode === "payment" || (mode === "auto" && inferredIsPayment);
  const isSetup = mode === "setup" || (mode === "auto" && inferredIsSetup);

  const stripe = useStripe();
  const elements = useElements();

  safeConsole.debug(
    "[stripe] Using publishable key:",
    (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE || "").slice(0, 10),
    "… (test? ->",
    (process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE || "").startsWith(
      "pk_test_"
    ),
    ")"
  );

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successUI, setSuccessUI] = useState(false);
  const [awaiting, setAwaiting] = useState(false);
  const submitting = useRef(false);
  const [cardComplete, setCardComplete] = useState({
    number: false,
    expiry: false,
    cvc: false,
  });

  // Track if we've already auto-submitted SetupIntent for this stage
  const [autoSubmittedOnce, setAutoSubmittedOnce] = useState(false);

  // 🔁 Reset UI whenever we switch between PaymentIntent and SetupIntent
  useEffect(() => {
    setSuccessUI(false);
    setAwaiting(false);
    submitting.current = false;
    setIsProcessing(false);
    setError(null);
    setAutoSubmittedOnce(false);

    safeConsole.log("🔄 [StripePaymentForm] Stage reset for new intent", {
      mode,
      hasClientSecret: !!clientSecret,
      clientSecretPrefix: clientSecret?.slice(0, 7),
    });
  }, [clientSecret, mode]);

  const handleCardChange =
    (field: "number" | "expiry" | "cvc") => (event: any) => {
      setCardComplete((prev) => ({ ...prev, [field]: event.complete }));
      if (error) setError(null);
    };

  const isFormComplete =
    cardComplete.number && cardComplete.expiry && cardComplete.cvc;

  const cardElementStyle = {
    style: {
      base: {
        fontSize: "16px",
        color: "#374151",
        fontFamily: "Inter, system-ui, sans-serif",
        "::placeholder": { color: "#9CA3AF" },
        ":-webkit-autofill": { color: "#374151" },
      },
      invalid: { color: "#DC2626" },
    },
  } as const;

  // Core processor used by both manual submit and auto-submit
  const processPayment = async (autoTriggered: boolean = false) => {
    if (!stripe || !elements || submitting.current || awaiting || successUI) return;

    const hasSecretPart = clientSecret && clientSecret.includes("_secret_");
    const looksLikePI = clientSecret?.startsWith("pi_");
    const looksLikeSI = clientSecret?.startsWith("seti_");

    if (autoTriggered) {
      // Ensure we only auto-trigger once per stage
      setAutoSubmittedOnce(true);
    }

    if (!clientSecret || clientSecret.length < 50 || !hasSecretPart) {
      const msg = "Invalid client secret. Please try again.";
      setError(msg);
      onError(msg);
      return;
    }
    if (isPayment && !looksLikePI) {
      const msg = "Invalid payment intent. Please try again.";
      setError(msg);
      onError(msg);
      return;
    }
    if (isSetup && !looksLikeSI) {
      const msg = "Invalid setup intent. Please try again.";
      setError(msg);
      onError(msg);
      return;
    }
    if (isPayment && (amount == null || !currency)) {
      const msg = "Missing amount or currency for payment.";
      setError(msg);
      onError(msg);
      return;
    }

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) {
      const msg = "Card number input not ready";
      setError(msg);
      onError(msg);
      return;
    }

    submitting.current = true;
    setIsProcessing(true);
    setError(null);

    try {
      const { paymentMethod, error: pmError } =
        await stripe.createPaymentMethod({
          type: "card",
          card: cardNumberElement,
          billing_details: { name: "", email: "" },
        });
      if (pmError) {
        const message = pmError.message || "Card error";
        setError(message);
        onError(message);
        setIsProcessing(false);
        return;
      }

      if (isPayment) {
        const reference = clientSecret.split("_secret_")[0];
        const resultUrl = `/payment-success?payment_intent=${encodeURIComponent(reference)}`;
        const verify = () => {
          try { markAwaitingVerification(sessionStorage, reference); } catch {}
          setAwaiting(true);
          if (redirectOnSuccess) window.location.href = resultUrl;
        };

        // Once confirmation starts, an interrupted or redirected request is uncertain.
        if (redirectOnSuccess) {
          try { markAwaitingVerification(sessionStorage, reference); } catch {}
        }
        const { error: submitError, paymentIntent } =
          await stripe.confirmCardPayment(clientSecret, {
            payment_method: paymentMethod!.id,
            return_url: `${window.location.origin}${resultUrl}`,
          });

        if (submitError) {
          // One-time declines are verified before offering basket retry.
          if (!redirectOnSuccess && submitError.type === "card_error") {
            const message = submitError.message || "Your card could not be accepted. Check your details or use another card.";
            setError(message);
            onError(message);
          } else {
            verify();
          }
          return;
        }

        const outcome = classifyIntent(paymentIntent?.status);
        if (outcome === "success") {
          if (redirectOnSuccess) verify();
          else {
            setSuccessUI(true);
            onSuccess();
          }
          return;
        }

        // Processing, additional authentication, and unknown outcomes are not success.
        verify();
        return;
      }

      // SetupIntent (card-on-file)
      const { error: setupErr, setupIntent } = await stripe.confirmCardSetup(
        clientSecret,
        {
          payment_method: paymentMethod!.id,
          return_url: `${window.location.origin}/billing-complete`,
        }
      );

      if (setupErr) {
        const message =
          process.env.NODE_ENV === "production"
            ? "Something went wrong"
            : setupErr.message || "Setup failed";
        setError(message);
        onError(message);
        setIsProcessing(false);
        return;
      }

      if (setupIntent && classifyIntent(setupIntent.status) === "success") {
        safeConsole.log("✅ [StripePaymentForm] SetupIntent succeeded", {
          setupIntentId: setupIntent.id,
          status: setupIntent.status,
        });
        setSuccessUI(true);
        onSetupSuccess?.(setupIntent.id);
        setIsProcessing(false);
        return;
      }

      if (classifyIntent(setupIntent?.status) === "pending") {
        setAwaiting(true);
        return;
      }

      const message =
        process.env.NODE_ENV === "production"
          ? "Something went wrong"
          : `Setup status: ${setupIntent?.status || "unknown"}`;
      setError(message);
      onError(message);
      setIsProcessing(false);
    } catch (err: any) {
      setAwaiting(true);
      const message = "We could not confirm the outcome. Check your payment history or contact us before trying again.";
      setError(message);
      onError(message);
    } finally {
      submitting.current = false;
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await processPayment(false);
  };

  // 🔁 Auto-submit SetupIntent when:
  //  - we are in `mode="setup"`
  //  - this is a chained billing flow (`autoSubmitSetup === true`)
  //  - card details are already complete (from the PaymentIntent step)
  //  - we haven't auto-submitted yet
  useEffect(() => {
    if (
      isSetup &&
      autoSubmitSetup &&
      !autoSubmittedOnce &&
      stripe &&
      elements &&
      !isProcessing &&
      !successUI &&
      !awaiting &&
      clientSecret
    ) {
      // When auto-submitting after PaymentIntent, the card was just successfully used
      // so we can proceed even if cardComplete state hasn't been updated yet
      const checkCardAndSubmit = async () => {
        const cardNumberElement = elements.getElement(CardNumberElement);
        if (!cardNumberElement) {
          safeConsole.log(
            "⏳ [StripePaymentForm] Waiting for card element to be ready..."
          );
          return;
        }

        // In auto-submit mode (chained from PaymentIntent), we trust the card is valid
        // since it was just used successfully. Proceed if form is complete OR in auto-submit mode
        const shouldProceed = isFormComplete || autoSubmitSetup;

        if (shouldProceed) {
          safeConsole.log(
            "⚡ [StripePaymentForm] Auto-submitting SetupIntent for chained billing flow",
            {
              isFormComplete,
              autoSubmitSetup,
              hasCardElement: !!cardNumberElement,
              mode,
              clientSecretPrefix: clientSecret?.slice(0, 10),
            }
          );
          await processPayment(true);
        } else {
          safeConsole.log(
            "⏳ [StripePaymentForm] Waiting for card to be complete...",
            {
              cardComplete,
              isFormComplete,
            }
          );
        }
      };

      // Small delay to ensure elements are ready after mode switch
      // This gives Stripe Elements time to initialize with the new clientSecret
      const timeoutId = setTimeout(() => {
        void checkCardAndSubmit();
      }, 150);

      return () => clearTimeout(timeoutId);
    }
  }, [
    isSetup,
    autoSubmitSetup,
    autoSubmittedOnce,
    stripe,
    elements,
    isFormComplete,
    isProcessing,
    successUI,
    awaiting,
    clientSecret,
    cardComplete,
    mode,
  ]);

  const payCta =
    isPayment && amount != null && currency
      ? `Pay ${new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency.toUpperCase(),
        }).format(toMajor(amount, currency))}`
      : "Set up payment method";

  return (
    <div className="relative">
      {onClose && (
        <div className="absolute top-4 right-4">
          <button
            disabled={isProcessing || awaiting || successUI}
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            title="Back to checkout"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      )}

      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mb-4">
          <Shield className="w-6 h-6 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {isPayment ? "Secure Payment" : "Secure Billing Setup"}
        </h2>
        <p className="text-gray-600">
          {isPayment
            ? `Complete your purchase for ${productName}`
            : `Add a payment method for ${productName}`}
        </p>
      </div>

      {isPayment && amount != null && currency && (
        <div className="bg-gray-50 rounded-[12px] p-4 mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-medium text-gray-700">
              Order Summary
            </span>
            <Badge variant="secondary" className="text-xs">
              Secure
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: currency.toUpperCase(),
                }).format(toMajor(amount, currency))}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Processing Fee</span>
              <span className="font-medium">Free</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span className="text-green-600">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: currency.toUpperCase(),
                  }).format(toMajor(amount, currency))}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isSetup && (
        <div className="bg-blue-50 rounded-[12px] p-4 mb-6 border border-blue-200">
          <p className="text-sm text-blue-800">
            You’re adding a payment method. You may be charged later according
            to your plan.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-3">
              Payment Method
            </label>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Card Number
              </label>
              <div className="relative">
                <div className="border-2 border-gray-200 rounded-[12px] p-4 bg-white hover:border-blue-300 focus-within:border-blue-500 transition-colors">
                  <CardNumberElement
                    options={{ style: cardElementStyle.style }}
                    onChange={handleCardChange("number")}
                  />
                </div>
                <div className="absolute top-4 right-4">
                  <div className="flex items-center gap-2">
                    <img src="/icons/visa.png" alt="Visa" className="w-8 h-7" />
                    <img
                      src="/icons/mastercard.png"
                      alt="Mastercard"
                      className="w-8 h-7"
                    />
                    <img src="/icons/amex.png" alt="AMEX" className="w-8 h-7" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expiry Date
                </label>
                <div className="border-2 border-gray-200 rounded-[12px] p-4 bg-white hover:border-blue-300 focus-within:border-blue-500 transition-colors">
                  <CardExpiryElement
                    options={{ style: cardElementStyle.style }}
                    onChange={handleCardChange("expiry")}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CVC
                </label>
                <div className="border-2 border-gray-200 rounded-[12px] p-4 bg-white hover:border-blue-300 focus-within:border-blue-500 transition-colors">
                  <CardCvcElement
                    options={{ style: cardElementStyle.style }}
                    onChange={handleCardChange("cvc")}
                  />
                </div>
              </div>
            </div>
          </div>

          {awaiting && (
            <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-gray-800">
              Your payment or billing setup is awaiting confirmation. Do not submit another payment. Check your payment history or contact us for help.
              <a className="block mt-2 text-blue-700 underline" href="/dashboard/payments">Payment history</a>
            </div>
          )}
          {!stripe && <p role="status" className="text-sm text-gray-700">Secure payment is loading. If it remains unavailable, contact us before trying again.</p>}
          {error && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-[12px]">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-red-800">Error</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-6 py-4">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Lock className="w-4 h-4" />
              <span>256-bit SSL</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Shield className="w-4 h-4" />
              <span>PCI Compliant</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Zap className="w-4 h-4" />
              <span>Instant</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Button
            type="submit"
            disabled={!stripe || isProcessing || !isFormComplete || successUI || awaiting}
            className={`w-full py-4 rounded-[12px] font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
              successUI
                ? "bg-green-600 hover:bg-green-600"
                : "bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
            } text-white`}
          >
            {awaiting ? (
              <span>Awaiting confirmation</span>
            ) : successUI ? (
              <div className="flex items-center justify-center">
                <CheckCircle className="w-5 h-5 mr-3" />
                <span>
                  {isPayment ? "Payment Successful!" : "Setup Complete!"}
                </span>
              </div>
            ) : isProcessing ? (
              <div className="flex items-center justify-center">
                <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                <span>
                  {isPayment ? "Processing Payment..." : "Saving Card..."}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-center">
                <CreditCard className="w-5 h-5 mr-3" />
                <span>{payCta}</span>
                <ChevronRight className="w-5 h-5 ml-2" />
              </div>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

/* =============== Exported wrapper with dynamic stripeAccount =============== */

interface StripePaymentFormProps {
  clientSecret: string;
  mode?: "payment" | "setup" | "auto";
  amount?: number;
  currency?: string;
  onSuccess: () => void;
  onSetupSuccess?: (setupIntentId: string) => void;
  onError: (error: string) => void;
  onClose?: () => void;
  productName?: string;
  bookingId?: string | null;
  /** Only for Connect flows */
  stripeAccountId?: string;
  /** Whether to redirect to /payment-success after PI success */
  redirectOnSuccess?: boolean;
  /** Auto-run SetupIntent when chained from a billing flow (intentType="both") */
  autoSubmitSetup?: boolean;
}

export default function StripePaymentForm({
  clientSecret,
  mode = "auto",
  amount,
  currency,
  onSuccess,
  onSetupSuccess,
  onError,
  onClose,
  productName,
  bookingId,
  stripeAccountId,
  redirectOnSuccess = true,
  autoSubmitSetup = false,
}: StripePaymentFormProps) {
  const elementsStripe = useMemo(() => {
    if (!stripePublishableKey) return null;
    return loadStripe(
      stripePublishableKey,
      stripeAccountId ? { stripeAccount: stripeAccountId } : undefined
    );
  }, [stripeAccountId]);

  if (!elementsStripe) return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4">
      Secure payment is unavailable. Please contact us before trying again.
      <button type="button" onClick={onClose} className="block mt-2 underline">Back to checkout</button>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <Elements stripe={elementsStripe}>
            <PaymentForm
              clientSecret={clientSecret}
              mode={mode}
              amount={amount}
              currency={currency}
              onSuccess={onSuccess}
              onSetupSuccess={onSetupSuccess}
              onError={onError}
              onClose={onClose}
              productName={productName}
              bookingId={bookingId}
              redirectOnSuccess={redirectOnSuccess}
              autoSubmitSetup={autoSubmitSetup}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
}
