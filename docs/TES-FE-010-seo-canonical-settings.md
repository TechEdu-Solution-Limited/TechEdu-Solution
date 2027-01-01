# TES-FE-010 — SEO and canonical URL settings

## Frontend change set

- The canonical production origin is `https://www.techedusolution.com` (matching the public website). The root metadata base, page-specific canonical and Open Graph URLs, robots.txt, sitemap.xml, pricing structured data and product metadata use that origin. Pricing tabs share the pricing landing-page canonical.
- The root layout no longer assigns the homepage canonical to all descendant pages. Public directory/detail pages have route-specific metadata. Application, sample-talent detail (currently the same example for every slug), and internal CV template test pages do not inherit another page's canonical and are marked noindex. The existing privacy-policy holding page remains noindex and omitted from the sitemap until its approved notice is published.
- An exact production-host-only permanent Next.js redirect sends the bare domain to www using a path wildcard. Preview and local hosts do not match it. Existing career and legal redirects remain; slashless URLs are the canonical convention, and the existing skip-trailing-slash-redirect behaviour remains in place.
- Sitemap includes existing public job, talent and CV sample listing routes, deduplicates product URLs, omits disabled/malformed entries, and uses actual valid product modification/creation timestamps instead of inventing a new modification date on every request. It falls back to static routes if the catalogue API is unavailable.
- Corrected the pricing structured-data telephone placeholder to the previously confirmed customer contact number. No displayed or structured-data prices, billing logic, application functionality, legal text, DNS, third-party account or hosting configuration were changed.

## Site verification — owner input required

Placeholder verification tags were removed from all seven affected metadata files. The root metadata reads the following optional build-time environment variables; absent, empty or obvious example values emit no verification tags.

| Environment variable | Source |
| --- | --- |
| GOOGLE_SITE_VERIFICATION | Approved HTML meta tag token from Google Search Console |
| YANDEX_SITE_VERIFICATION | Approved Yandex Webmaster token, if used |
| YAHOO_SITE_VERIFICATION | Approved Yahoo verification token, if used |

Use the token value, not the entire HTML tag. Add real values to the production hosting environment (not the repository), rebuild/redeploy and complete verification in the associated account. Do not invent values. If Google domain ownership is already managed through DNS, the owner should confirm whether an HTML token is necessary. The previous NEXT_PUBLIC_SITE_URL override is no longer used for canonical output, preventing a staging/preview value from appearing in production SEO metadata.

## Verification before merge

Run `node --test tests/*.test.cjs` (Node 24). Includes source assertions, the actual robots/sitemap functions using mocked fetch and environment values, verification handling, metadata scope and the redirect configuration. This is not a deployed redirect or browser SEO test. The local Next.js build is blocked because dependencies are unavailable in this workspace (`next: not found`).

On deployment preview and then production:
- inspect rendered canonical and social URLs for home, contact, pricing, training, product detail, companies, careers and legal routes at desktop and mobile widths; confirm each follows the intended path and there is no homepage-canonical inheritance;
- check the apex redirect including a nested path and query string, a www URL (no redirect loop), and the old career/legal aliases; confirm hosting edge/DNS rules agree (redirects at the edge may take precedence);
- check robots.txt and the sitemap for www-only URLs and a still-excluded privacy holding page;
- confirm the production Google token and any applicable provider tokens after deployment, and request sitemap submission/search console validation with the account owner.

Existing social preview image asset references are outside the requested host/verification scope; some named OG files are not present in the repository and may need a separate media audit. No hosting-level changes, live DNS edits, indexing submission or ownership verification were attempted.
