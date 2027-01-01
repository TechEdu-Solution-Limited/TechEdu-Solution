const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { classifyIntent, isPaymentReference, referenceFromSecret, verifyPaymentResponse, formatVerifiedAmount, rememberPendingCheckout, readPendingCheckout, markAwaitingVerification, reconcileCheckout } = require("../lib/payments/journey.ts");
const read = file => readFileSync(path.join(__dirname, "..", file), "utf8");
const reference = "pi_fixture123";
const payment = { transactionId: reference, provider: "stripe", webhookReceived: true, status: "success", productId: "product-1", amount: 350000, currency: "gbp" };
const envelope = (...data) => ({ data: { success: true, data } });
function storage() {
  const values = new Map();
  return { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
}

test("only completed Stripe intents trigger success; processing, authentication and capture are pending", () => {
  assert.equal(classifyIntent("succeeded"), "success");
  for (const status of ["processing", "requires_action", "requires_capture"]) assert.equal(classifyIntent(status), "pending");
  for (const status of ["requires_payment_method", "canceled", undefined]) assert.equal(classifyIntent(status), "unconfirmed");
});

test("only an exact matching webhook-confirmed Stripe payment verifies success", () => {
  assert.deepEqual(verifyPaymentResponse(envelope(payment), reference), { kind: "success", payment });
  for (const record of [{...payment, transactionId: "pi_other"}, {...payment, webhookReceived: false}, {...payment, provider:"other"}, {...payment, status:"pending"}]) {
    assert.equal(verifyPaymentResponse(envelope(record), reference).kind, "pending");
  }
  assert.equal(verifyPaymentResponse(envelope(payment,payment), reference).kind, "pending");
});
test("failed confirmation is distinct from pending and missing results", () => {
  const failed = {...payment, status:"failed"};
  assert.deepEqual(verifyPaymentResponse(envelope(failed), reference), { kind:"failed", payment: failed });
  assert.equal(verifyPaymentResponse(envelope({...failed, webhookReceived:false}), reference).kind, "pending");
  assert.equal(verifyPaymentResponse(envelope(), reference).kind, "pending");
  assert.equal(verifyPaymentResponse(envelope({...payment, status:"refunded"}), reference).kind, "pending");
  assert.throws(() => verifyPaymentResponse({data:{success:false}}, reference), /unavailable/);
});
test("reference validation excludes incomplete or secret-bearing references", () => {
  assert.equal(isPaymentReference(reference), true);
  for (const value of [null, "", "pi_", "other", reference+"_secret_fixture", "pi_hello world"]) assert.equal(isPaymentReference(value), false);
  assert.equal(referenceFromSecret(reference+"_secret_fixture"), reference);
  assert.equal(referenceFromSecret("seti_sample_secret_fixture"), null);
});
test("verified GBP and zero-decimal amounts are displayed from minor units", () => {
  assert.equal(formatVerifiedAmount(payment), "£3,500.00");
  assert.match(formatVerifiedAmount({...payment, currency:"JPY",amount:500}), /500/);
  assert.equal(formatVerifiedAmount({...payment,amount:-1}), null);
  assert.equal(formatVerifiedAmount({...payment,currency:"invalid"}), null);
});
test("pending outcome preserves checkout; exact confirmed success removes only matching selection", () => {
  const s = storage();
  s.setItem("checkout.selection", JSON.stringify([{itemId:"product-1"}]));
  s.setItem("checkout.preview", "{}"); s.setItem("checkout.mode", "one_time");
  rememberPendingCheckout(s, reference, "product-1");
  markAwaitingVerification(s, reference);
  assert.equal(readPendingCheckout(s).awaiting, true);
  assert.equal(reconcileCheckout(s, {kind:"pending"}), null);
  assert.equal(reconcileCheckout(s, {kind:"success",payment:{...payment,productId:"other"}}), null);
  assert.equal(reconcileCheckout(s, {kind:"success",payment:{...payment,transactionId:"pi_other"}}), null);
  assert.equal(reconcileCheckout(s, {kind:"success",payment}), "product-1");
  assert.equal(readPendingCheckout(s), null);
  assert.equal(s.getItem("checkout.selection"), null);
  assert.equal(s.getItem("checkout.preview"), null);
  assert.equal(reconcileCheckout(s, {kind:"success",payment}), null);
});
test("failed payment keeps the basket selection and releases matching pending state", () => {
  const s = storage(); s.setItem("checkout.selection", JSON.stringify([{itemId:"product-1"}]));
  rememberPendingCheckout(s, reference, "product-1"); markAwaitingVerification(s, reference);
  assert.equal(reconcileCheckout(s, {kind:"failed",payment:{...payment,status:"failed"}}), null);
  assert.notEqual(s.getItem("checkout.selection"), null);
  assert.equal(readPendingCheckout(s), null);
});
test("unrelated checkout selection is not cleared by result reconciliation", () => {
  const s = storage(); s.setItem("checkout.selection", JSON.stringify([{itemId:"other"}]));
  rememberPendingCheckout(s, reference, "product-1");
  assert.equal(reconcileCheckout(s, {kind:"success",payment}), "product-1");
  assert.notEqual(s.getItem("checkout.selection"), null);
});
test("success and failure routes use the same authenticated verification and do not rely on redirect status or amount", () => {
  const result = read("components/PaymentResult.tsx");
  assert.match(read("components/PaymentSuccess.tsx"), /PaymentResult/);
  assert.match(read("components/PaymentFailed.tsx"), /PaymentResult/);
  assert.match(result, /getApiRequest\("\/api\/payments\/my-payments", token/);
  assert.match(result, /verifyPaymentResponse\(response, reference\)/);
  assert.match(result, /if \(!token\)/);
  assert.match(result, /15000/);
  assert.match(result, /controller\.abort\(\)/);
  assert.doesNotMatch(result, /get\("(redirect_status|amount|currency|product_name)"\)/);
  assert.match(result, /if \(!cartLoaded/);
});
test("checkout guards in-flight intent creation and waits for verified result before one-time basket removal", () => {
  const checkout = read("components/CheckoutPage.tsx");
  const stripe = read("components/StripePaymentForm.tsx");
  assert.match(checkout, /startingCheckout\.current/);
  assert.match(checkout, /if \(pending\?\.awaiting\)/);
  assert.match(checkout, /rememberPendingCheckout\(sessionStorage, reference, selectedItem\.id\)/);
  assert.match(checkout, /handlePaymentSuccess = async \(\) => \{[\s\S]*?if \(A_PAYMENT\) return;/);
  assert.match(stripe, /if \(redirectOnSuccess\) verify\(\);/);
  assert.match(stripe, /classifyIntent\(setupIntent\.status\) === "success"/);
  assert.match(stripe, /submitting\.current/);
  assert.match(stripe, /disabled=\{isProcessing \|\| awaiting \|\| successUI\}/);
});
