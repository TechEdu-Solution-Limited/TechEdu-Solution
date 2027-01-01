export type VerifiedPayment = {
  transactionId: string;
  provider: "stripe";
  status: string;
  webhookReceived: boolean;
  productId?: string;
  amount?: number;
  currency?: string;
};

export type PaymentOutcome =
  | { kind: "pending" }
  | { kind: "success" | "failed"; payment: VerifiedPayment };

export function isPaymentReference(value: unknown): value is string {
  return typeof value === "string" && /^pi_[A-Za-z0-9_]{1,200}$/.test(value) &&
    !value.includes("_secret_");
}

export function referenceFromSecret(secret: unknown): string | null {
  if (typeof secret !== "string" || !secret.includes("_secret_")) return null;
  const reference = secret.split("_secret_")[0];
  return isPaymentReference(reference) ? reference : null;
}

export function classifyIntent(status: string | undefined) {
  if (status === "succeeded") return "success";
  if (status === "processing" || status === "requires_action" || status === "requires_capture") return "pending";
  return "unconfirmed";
}

/** Only a matching, webhook-confirmed record from the authenticated API is authoritative. */
export function verifyPaymentResponse(response: unknown, reference: string): PaymentOutcome {
  if (!isPaymentReference(reference)) return { kind: "pending" };
  const envelope = (response as { data?: { success?: boolean; data?: unknown } })?.data;
  if (envelope?.success !== true || !Array.isArray(envelope.data)) {
    throw new Error("Payment history is unavailable.");
  }
  const matches = envelope.data.filter((record): record is VerifiedPayment =>
    record?.transactionId === reference && record?.provider === "stripe");
  if (matches.length !== 1 || matches[0].webhookReceived !== true) return { kind: "pending" };
  const payment = matches[0];
  if (payment.status === "success" || payment.status === "succeeded") return { kind: "success", payment };
  if (payment.status === "failed") return { kind: "failed", payment };
  return { kind: "pending" };
}

const zeroDecimal = new Set(["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);
export function formatVerifiedAmount(payment: VerifiedPayment): string | null {
  if (typeof payment.amount !== "number" || !Number.isSafeInteger(payment.amount) || payment.amount < 0 ||
      typeof payment.currency !== "string" || !/^[A-Za-z]{3}$/.test(payment.currency)) return null;
  const currency = payment.currency.toUpperCase();
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(
    payment.amount / (zeroDecimal.has(currency) ? 1 : 100)
  );
}

const pendingKey = "checkout.pendingPayment";
type PendingCheckout = { reference: string; itemId: string; awaiting: boolean };

export function readPendingCheckout(storage: Storage): PendingCheckout | null {
  try {
    const value = JSON.parse(storage.getItem(pendingKey) ?? "null");
    return isPaymentReference(value?.reference) && typeof value.itemId === "string" &&
      typeof value.awaiting === "boolean" ? value : null;
  } catch { return null; }
}

export function rememberPendingCheckout(storage: Storage, reference: string, itemId: string) {
  if (!isPaymentReference(reference) || !itemId) return;
  try { storage.setItem(pendingKey, JSON.stringify({ reference, itemId, awaiting: false })); } catch {}
}

export function markAwaitingVerification(storage: Storage, reference: string) {
  const pending = readPendingCheckout(storage);
  if (pending?.reference !== reference) return;
  try { storage.setItem(pendingKey, JSON.stringify({ ...pending, awaiting: true })); } catch {}
}

export function reconcileCheckout(storage: Storage, outcome: PaymentOutcome): string | null {
  if (outcome.kind === "pending") return null;
  const pending = readPendingCheckout(storage);
  if (!pending || pending.reference !== outcome.payment.transactionId ||
      pending.itemId !== outcome.payment.productId) return null;
  try {
    storage.removeItem(pendingKey);
    if (outcome.kind === "success") {
      const selection = JSON.parse(storage.getItem("checkout.selection") ?? "null");
      if (Array.isArray(selection) && selection.length === 1 && selection[0]?.itemId === pending.itemId) {
        for (const key of ["checkout.selection", "checkout.preview", "checkout.mode"]) storage.removeItem(key);
      }
    }
  } catch {}
  return outcome.kind === "success" ? pending.itemId : null;
}
