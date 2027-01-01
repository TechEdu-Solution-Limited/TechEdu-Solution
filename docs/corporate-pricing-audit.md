# TES-FE-006 — Corporate Service Pricing Updates

## Live baseline

On 1 January 2027 the public corporate consultancy catalog loaded nine service cards. The five reported services and four additional cards were reviewed. The catalogue derives its products from the read-only public API at runtime; source does not contain the production price amounts. Amounts below are observations and acceptance-test fixtures, not a new price list or new database prices.

| Verified product slug | Existing card | Public presentation after change | Reason |
| --- | --- | --- | --- |
| decision-leadership-workshop | £3,500 / person | From £3,500 per team | Private half-day from £3,500 for up to 30; full-day programme differs. |
| corporate-leadership-management-training | £2,750 / person | £2,750 per team | User-confirmed unit; duration discrepancy remains pending. |
| board-ai-decision-briefing | £2,500 / person | £2,500 | Remove misleading suffix. |
| ai-governance-implementation-sprint | £12,000 / person | From £12,000 per AI workflow | User-confirmed wording and starting amount. |
| ai-decision-gap-diagnostic | £5,000 / person | Contact us for pricing | Do not publish a price or unrelated keynote description until corrected. |
| ai-governance-training-for-organisations | £1,500 / person | From £1,500 per team | Public detail explicitly states private half-day workshop from £1,500 per team. |
| ai-decision-gap-keynote | £5,000 / person | From £5,000 UK in-person keynote | Public detail states UK in-person from £5,000, virtual from £3,000, other formats by quote; keep existing amount and detailed fee information. |
| ai-enable-ba--teams-training | £1,500 / person | £1,500 | Team programme, but page does not establish whether rate is per team or person. Confirm correct unit before adding label. |
| business-analysis-project-delivery-consulting | £500 / day person | £500 / day | Subscription cadence already in API/card; no invented per-person label. Detail now includes same cadence. Confirm whether recurring renewal is actually intended. |

Source UI also shows mixed duration data for other services (e.g. zero-hour/day values); no durations altered without approval. User requested confirmation of corporate leadership three vs twelve days.

## Implementation and limitations

- Shared pure display policy in `lib/pricing/corporatePresentation.ts` is deliberately scoped to Corporate & Business Consultancy, matches verified slugs and exact normalized title fallback, and uses actual API-derived price amounts. It separates visible suffix/prefix from existing billing model and quantity calculations. Unclassified flat corporate services get amount-only display instead of an automatic person suffix; unexpected billing model for reviewed fixed-price cards routes to enquiry instead of publishing a potentially false unit.
- Both public list and product detail use the same display component. The diagnostic's incorrect description is temporarily replaced with an enquiry notice, discount badge and purchase/wishlist actions are not exposed, its JSON-LD Offer is omitted and metadata description is neutral. Old browser basket snapshots for the diagnostic are removed with a notice, so an old checkout selection lacks an item; direct booking screen also guards the service. Other basket items remain. No database updates or payment changes are made. The API can still return the old diagnostic amount; server-side unpublishing or purchase prohibition is needed to prevent direct API calls or old clients from purchasing it. Existing in-progress payment intents are outside this frontend work.
- All authored amounts, billing units, tier quantities and duration fields are untouched; existing calculators and payment payloads remain unchanged. The frontend does not verify a live transaction.
- The actual pricing tab lives in the **separate** TechEdu-Solution-Admin frontend (reviewed commit 3a48f4da45f51a1309a441f8ee84d6e8e50a85fd), not this public site. Its PricingForms.tsx and product create/edit paths only accept team/person for per-unit models; normalizePricingForApi deletes unitName for flat models, and API payload handlers map only existing billing fields. The API repository (reviewed commit 46c5ebfab3c7cf177e9236a4eaf28bc99d054b24) has a PricingDto and Mongoose Product pricing schema with UNIT_NAME_ENUM person/team plus flat/per_unit billing. It has no independent price-display mode/label fields. Changing billing unitName or priceBasis to enable label flexibility would change quantity semantics or violate schema; do not do that.

## Permanent Admin/API follow-up

Coordinate with the backend owner to introduce validated display-only metadata separately from billing, e.g. `displayMode: "exact" | "from" | "enquiry"`, `displayUnitLabel` (string or approved option, empty allowed), and optional display context. Define when enquiry mode blocks purchases server-side, how metadata is stored and returned by the public API, and how to migrate existing products. Then update the Admin frontend pricing tab (create/edit, preview, payload mapping, validation) to edit these independent fields. Replace temporary public catalogue rules with persisted data only once all three repos are coordinated and tested. This ticket changes the public frontend repo only; no fake editor field or unsupported API payload is introduced.

## Review checklist

- Validate the live post-deployment cards and service details on both desktop and mobile, including all nine, anonymous and signed-in team accounts.
- Verify exact API billing configuration, amounts, currency, discounts, and checkout quote/booking in staging; no production payments. Confirm pricing labels correspond to server quote for the reviewed scope. Verify displayed from rates are not marketed as guaranteed final quotes.
- Confirm corporate leadership duration; correct diagnostic amount and content; confirm business-analysis team rate's billing unit, consulting frequency and renewal; update product descriptions and metadata via Admin.
- Ensure diagnostic server-side checkout is blocked until approval (client suppression is not an API security control).
- Build and typecheck full app; run Node regression tests. Admin and API changes are separate coordinated work requiring acceptance.
