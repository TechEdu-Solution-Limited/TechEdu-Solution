# TES-FE-005 — Cookie and storage audit / release handover

Reviewed merged frontend commit `d063b0e0db73318ed1ee4faab677f69ada114855`. Scope: repository tree, package manifest, root layout, cookie helpers/context, code-search matches and relevant call sites for browser storage, analytics, scripts, embeddings and third-party integrations. This is **not a production browser/network scan**. Search-index coverage, injected hosting scripts, backend Set-Cookie responses, vendor internals and environmental differences are not guaranteed by a source review.

## Known first-party cookies

| Name | Source / provider | Purpose | Lifetime configured in source | Proposed classification |
| --- | --- | --- | --- | --- |
| token | lib/cookies.ts, login/auth | Signed-in session | 2 days | Requested session |
| refreshToken | lib/cookies.ts, lib/apiFetch.ts | Renew access | 7 days (check refreshed value in live flow) | Requested session |
| userData | lib/cookies.ts, components/LoginPage.tsx | User/role context | 7 days | Requested account function |
| userId | login, Google callback, onboarding steps | Resume onboarding | 7 days | Requested account function |
| cookieConsent (legacy) | old banner cookie | Old unsynchronised choice | 7 days | Removed, targeted expiry in new provider |
| sidebar_state (legacy) | components/ui/sidebar.tsx | Write-only sidebar preference | 7 days | Removed unnecessary write, targeted expiry |

The existing authentication cookies are JS-accessible and userData contains personal information. Do not treat this audit as approving the storage architecture. Backend owner should review server-set HttpOnly session cookies, data minimisation, expiry/logout and server-side access controls; auth contract changes are outside this frontend ticket.

## Browser storage identified (not all are HTTP cookies)

| Storage keys | Location/lifetime | Purpose / review |
| --- | --- | --- |
| techedu.cookie-consent | localStorage, versioned decision expires after 180 days | Non-identifying consent choice; new single source of truth, including refusal. No consent presumed from old records. |
| cookieConsent | localStorage, legacy indefinite | Removed; old yes/no records did not control integrations. |
| cart | localStorage, until cleared/replaced | Basket; now only written for a non-empty basket after hydration. |
| checkout.selection, checkout.preview, checkout.mode | sessionStorage, tab/browser session | Restore checkout selection and preview. |
| checkout.pendingPayment (added in TES-FE-009; documented in TES-FE-011) | sessionStorage, tab/browser session; matching record removed on verified terminal outcome | Store Stripe payment reference, selected basket item ID, and awaiting-verification flag for checkout reconciliation. No card details or Stripe client secret stored. |
| pendingSetupPayload | localStorage, read/remove on billing-complete; writer not found in reviewed search | Billing flow; confirm ownership, content and lifetime. |
| cvId, cvDraftId, cv-builder-data, cv-builder-state, cv-builder-personal-info | localStorage, no common TTL found | CV editing/draft recovery and account-related work; some include personal data. |
| cv_template_config_* | localStorage | User template customisation. |
| cv-builder-tour-completed and configurable tour key | localStorage | Remember completion of requested interface tour. |
| shortlistedTalents, talentNotes, talentTags, talentSavedSearches, talentMessages_*, talentInterviews_* | localStorage, no common TTL found | Recruitment features and mock/client workflow data. |
| recruiter_jobs, jobDraft | localStorage; draft removed on successful submission in relevant flows | Job management/draft recovery. |

Operational storage is not used as permission to track visitors. The release owner should confirm each draft/preferences feature's necessity, triggers, retention, shared-browser risks and whether consent or another applicable exception is appropriate. Do not delete user-created drafts on marketing/media withdrawal. LocalStorage content may persist until removed; inspect old entries after logout and define retention. Some paths are prototypes; verify production availability.

## External providers / tracking

| Provider | Finding | Changes / verification |
| --- | --- | --- |
| YouTube/Google | Two active embeds, in career-development and corporate-consultancy. Home explainer uses a local MP4; its old iframe is commented. | Both active iframe URLs now generated only with current explicit external-media permission, using privacy-enhanced host and original video IDs. No third-party thumbnail/preconnect on rejection. Withdrawal unmounts players and prevents future requests, but cannot erase cookies already set on third-party origins. Confirm actual cookies/storage/requests in browser. |
| Stripe | Payment card form and unused eager stripePromise helper previously imported side-effect SDK. Stripe documents fraud identifiers including __stripe_mid, __stripe_sid, m; payment/Link cookies may differ. | Use pure SDK import; only call loader in payment form or explicit lazy helper. Retain payment/fraud capability on requested checkout, not marketing consent. Confirm actual cookies, names, lifetimes, domain, whether optional Link/analytics are enabled, payment provider settings and appropriate classification. |
| Google OAuth | Sign-in callback and userId | User-initiated sign-in; inspect actual Google cookies and redirects. |
| Firebase | Storage SDK and HTTP storage API; measurementId exists in config but no getAnalytics or firebase/analytics integration observed | Confirm actual storage/network and Firebase project settings. |
| EmailJS | Contact form sendForm | Only on enquiry submission; template and vendor settings to verify. |
| QR Server | CV sharing helper can generate api.qrserver.com image URLs; no integration verified active | Confirm call sites/actual traffic; no unsolicited load identified. |
| CV analytics/recruitment dashboard | CV score computed client-side; CV-sharing counters are in-memory state, dashboard reporting/business analytics are not general website tracking tags | Verify server events and avoid equating reporting UI with tracking consent. |
| Vercel / Netlify / backend | Deployment services, no browser tracker SDK observed in manifest | Hosting-injected analytics, logs, CDN/security cookies and backend responses not observable by repository search. |
| GA/GTM, Meta Pixel, Hotjar, PostHog, Plausible, Microsoft Clarity | No implemented site-wide integration found in reviewed code; old gtag/fbq examples were comments. | No imaginary consent categories or tags installed. If a tracking vendor is added, version the consent schema and block importing/loading the SDK and its endpoints before the relevant explicit choice. |

No new analytics or advertising tags are introduced. Cookie settings and Cookie Policy are linked from full/compact/dashboard legal navigation; policy page reflects the code findings, not an assertion of verified deployed inventory. A complete approved privacy notice remains separately outstanding.

## Test and release checklist

- Run `node --test tests/*.test.cjs` on Node with TypeScript stripping (Node 24 or Node 22 with flag if needed). Run full typecheck, Next.js build and browser preview.
- Using a new browser profile on desktop and mobile, capture Cookies, Local Storage, Session Storage, IndexedDB and network traffic on public pages before choice, after rejection, after accept, after settings save, after withdrawal and on refresh/navigation.
- Confirm no requests to YouTube, Googlevideo or optional media endpoints before affirmative consent. Verify player requests only after accept, and no new embed on withdrawal or after expiry. Cross-origin storage already written requires the visitor's browser controls; no attempt to erase unrelated cookies.
- Compare clean-profile request/cookie inventories and confirm actual domain, purpose, lifetime and provider for every item, including API response Set-Cookie headers, Stripe, hosting/CDN, Google OAuth and file/enquiry flows. Use authorised staging and synthetic data.
- Verify rejection does not block login, account onboarding, cart, checkout, payment fraud controls, booking, enquiry or CV features. Test payment and upload using sandbox credentials only.
- Confirm consent decisions survive same-origin reload/navigation; reject/accept are equally prominent; cookie settings reachable on desktop/mobile/full/compact/dashboard; keyboard access and narrow screen scrolling work.
- Confirm staging consent choices and deployed inventory; obtain company/privacy owner sign-off for classifications, 180-day duration and Cookie Policy. If any non-essential technology is found at deployment, disable or strictly gate it before release. Don't claim the audit establishes legal compliance.

References:
- ICO Storage and Access Technologies guidance (final April 2026): https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/
- YouTube privacy-enhanced embed guidance: https://support.google.com/youtube/answer/171780
- Stripe JS pure import: https://github.com/stripe/stripe-js#including-stripejs
- Stripe cookies and fraud/Link explanation: https://stripe.com/legal/privacy-center
