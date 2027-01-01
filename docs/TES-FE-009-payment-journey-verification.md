# TES-FE-009 — Payment journey verification

## Scope and findings

- Provider: Stripe, via Stripe.js and Stripe Elements. No change to provider, prices, quote calculations, API contracts, billing schedule, or backend.
- Both payment-return routes use the existing authenticated `GET /api/payments/my-payments` endpoint. Only a matching Stripe transaction with a webhook-confirmed success or failure is treated as final; unknown, unavailable, and delayed results remain unconfirmed. URL amounts, status and other unverified fields are not displayed.
- Prevent simultaneous checkout and card-confirmation submissions within the current browser session. A pending one-time checkout is directed to verification before another one-time intent is created in the same tab. Only a verified matching successful product/transaction removes that basket item. A verified failure retains the basket. The same-tab guard is not server-side idempotency or cross-device protection.
- Processing PaymentIntents and SetupIntents no longer trigger success callbacks. Existing subscription/instalment workflow and billing contracts are otherwise unchanged; verify their chained and authentication flows in staging.
- Confirmation email is issued by the backend after successful Stripe webhook processing; no frontend email-delivery assertion is made. The payment controller reviewed does not expose a refund endpoint, and the payment status schema does not define a refund status. No refund button, endpoint, or policy was invented.

## Test evidence

Run `node --test tests/*.test.cjs` (Node 24). Fixtures exercise success, failure, processing, missing/mismatched records, malformed API responses, amount presentation, storage reconciliation, and frontend integration assertions. These are mocked/unit/static regression tests, not actual Stripe transactions. Full Next.js build could not run here because dependencies are unavailable (`next: not found`).

## Required staging sign-off (before production)

Use a confirmed Stripe sandbox/test-mode frontend **and** backend, a dedicated test customer/inbox, a test product and the deployment team's approved test credentials. Do not submit real customer data or live payments.

| Scenario | Expected result |
| --- | --- |
| Desktop and mobile basket → checkout → successful test payment | Correct amount and currency; one intent; pending until matching webhook-confirmed record; only purchased basket item removed; payment history and bookings accessible. |
| Declined test payment | Confirmed failure, basket retained, controlled retry after verification. |
| Authentication/redirect and delayed webhook | No premature success, safe pending screen, check again after webhook; ensure recurring and instalment setup flows behave correctly. |
| Missing reference, signed-out session, API timeout | No fabricated success or charge claim; useful recovery actions. |
| Confirmation email | Backend/SMTP owner verifies delivery to the test account email and matching reference/amount. |
| Refund in Stripe sandbox | Payment/backend owner performs authorised sandbox refund, verifies Stripe and application record, customer notification and booking/access handling. Frontend does not initiate refunds. |

The frontend repository has no verified sandbox credentials or staging runtime in this environment. No live payment, real refund or email was attempted. Backend owner should confirm the refund workflow and status contract and server-side idempotency, as well as webhook/email delivery. Desktop/mobile end-to-end verification and full build remain required.
