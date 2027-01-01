# TES-FE-008 — Enquiry Forms and File Upload Verification

## Scope and findings

Public website inquiry routes and submission handlers reviewed on 1 January 2027; no account or customer data accessed. Public contact and consultation pages were opened on desktop before the changes. No real email, upload, booking, or payment was submitted.

| Entry point | Existing destination or workflow | Result |
| --- | --- | --- |
| /contact — ContactForm | EmailJS browser SDK, configured service ID, template ID and public key | Only public email enquiry form found in repository search and service-page review. Fields, optional attachment, required privacy acknowledgment and optional marketing consent present. Actual destination and inbox delivery unverified. |
| /contact — Partnership & Hiring Inquiries | mailto:info@techedusolution.com | A direct email link, not a second form. No destination changed. |
| Academic, career, corporate, CareerConnect, pricing and home enquiry calls to action | Existing contact/free-consultation routes or mailto links | Reviewed as entry points, not separate submission handlers. Existing direct email destinations remain unchanged. |
| /free-consultation | FreeBookingModal posts to /api/free-booking; server returns booking URL | Two services loaded on desktop. Booking workflow was reviewed in source; backend booking delivery and email recipient are unverified. No booking POST made or altered. |
| Newsletter | Intentionally unavailable pending integration; separate from enquiry | Left unchanged. |
| Paid booking attachments, job applications, authenticated uploads | Existing distinct workflows | Outside public enquiry scope; no change to payment, application, account or server upload flows. |

The contact page displays info@techedusolution.com. This is a verified public direct contact address, **not proof** that the EmailJS template sends to this address. EmailJS template recipient, Reply-To, service, plan, and attachment configuration are managed in the provider dashboard, not committed in frontend source. Corporate/CareerConnect pages use contact@techedusolution.com and career development links to career@techedusolution.com. Pricing displayed info@techedusolution.com but linked to contact@techedusolution.com; report this discrepancy for owner confirmation, do not invent a unified recipient.

## Targeted frontend changes

- Enforce the already advertised optional single attachment formats (PDF, DOC, DOCX, TXT, JPG/JPEG, PNG) and 5 MB frontend maximum (5 × 1024 × 1024 bytes). Reject empty, oversized, unsupported and known MIME-mismatched files at selection and recheck before dispatch. Keep selected invalid files visible with an error until removed or replaced. Unspecified/generic browser MIME types fall back to the extension. This is browser validation, not malware scanning or server enforcement.
- Preserve existing form field names, consent data, required fields and existing subject/message limits; reject whitespace-only values and malformed nonempty optional phone values without requiring a UK prefix. Native HTML email validation remains active. Explicit multipart form encoding, synchronous single-flight guard, and configured EmailJS SDK options; missing configuration or provider failure is shown with a direct-contact fallback. No automatic retry and no form reset on failure.
- A provider status 200 confirms the request was accepted; it does not establish receipt in the destination inbox or confirm the file arrived. Form reset and success feedback occur only after the provider confirms the request. Status and attachment feedback are announced accessibly; the existing image no longer forces a 400 px width on narrow screens.

## Required provider-side verification (not changed)

- Confirm the To Email and Reply-To values in the existing EmailJS template. Confirm which approved inbox receives contacts and who has access. Consult [EmailJS template attachments documentation](https://www.emailjs.com/docs/user-guide/file-attachments/) and set attachment type to Form File Attachment with parameter name user_file. Template rendering a filename does not itself attach a file.
- Confirm the plan supports attachments at the advertised site limit. [EmailJS plan comparison](https://www.emailjs.com/pricing/) describes plan-specific attachment limits; provider/mailbox limits can be lower than the site's existing 5 MB maximum. Do not infer the account's plan or change price/limits without confirmation.
- Confirm the three existing NEXT_PUBLIC_EMAILJS_* settings are configured in the deployed environment without sharing credentials. Use a staging template/inbox (or an explicitly approved synthetic production test) to verify delivery with/without attachment and opted-in/opted-out consent, and inspect the actual attachment in the receiving inbox.
- Verify /api/free-booking success, failure and confirmation destination in the approved test environment; provider/server confirmation and actual scheduling are not verified by frontend source.

## Manual acceptance checks (pending on updated build)

1. At desktop and mobile widths, open /contact, try submitting without required fields and privacy acknowledgment; verify no outbound message. Optional marketing starts unchecked.
2. Select a synthetic allowed file, an unsupported file, an empty file, and a file above the existing 5 MB cap. Reject invalid selections visibly, replace/remove and retry. Try a valid small attachment supported by the confirmed account plan.
3. With a designated staging inbox and actual provider configuration, send a synthetic enquiry without attachment and one with attachment. Verify provider success, received subject/body/attachment and consent metadata; check failure retains entered values and does not claim success. Confirm rapid double submits do not dispatch a second request.
4. In authorized staging, open each consultation modal, check required fields and booking URL response, without real customer data. No real booking was created during this audit.

Additional link observations only: repository has no /book-call or /services page for the contact quick-navigation links. These are separate navigation findings; no unrelated route or destination changes are included.
