const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  CONSENT_MAX_AGE_MS,
  createConsentRecord,
  isCurrentConsent,
  parseConsent,
  youtubeEmbedUrl,
} = require("../lib/privacy/cookieConsent.ts");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const now = Date.parse("2027-01-01T12:00:00Z");
const video = "9uZK7zWObdY";

test("no saved choice or rejected choice produces no optional media URL", () => {
  assert.equal(parseConsent(null, now), null);
  assert.equal(youtubeEmbedUrl(null, video, now), null);
  const rejected = createConsentRecord({ externalMedia: false }, now);
  assert.equal(rejected.externalMedia, false);
  assert.equal(youtubeEmbedUrl(rejected, video, now), null);
});

test("explicit permission enables only privacy-enhanced YouTube URL for valid video IDs", () => {
  const accepted = createConsentRecord({ externalMedia: true }, now);
  assert.deepEqual(accepted, { version: CONSENT_VERSION, externalMedia: true, decidedAt: now });
  assert.equal(youtubeEmbedUrl(accepted, video, now), "https://www.youtube-nocookie.com/embed/" + video);
  assert.equal(youtubeEmbedUrl(accepted, "jw-i1qjAOt8", now), "https://www.youtube-nocookie.com/embed/jw-i1qjAOt8");
  assert.equal(youtubeEmbedUrl(accepted, "https://example.com", now), null);
});

test("accepted and rejected choices round-trip independently and withdrawal stops media", () => {
  const accepted = createConsentRecord({ externalMedia: true }, now);
  const restored = parseConsent(JSON.stringify(accepted), now + 1000);
  assert.deepEqual(restored, accepted);
  assert.ok(youtubeEmbedUrl(restored, video, now + 1000));
  const revoked = createConsentRecord({ externalMedia: false }, now + 2000);
  const restoredRejection = parseConsent(JSON.stringify(revoked), now + 3000);
  assert.deepEqual(restoredRejection, revoked);
  assert.equal(youtubeEmbedUrl(restoredRejection, video, now + 3000), null);
  assert.equal(CONSENT_STORAGE_KEY, "techedu.cookie-consent");
});

test("legacy, malformed, unsupported, non-boolean and future records fail closed", () => {
  for (const raw of [
    "accepted", "rejected", '"accepted"', "{", "null", "true",
    JSON.stringify({ externalMedia: true, decidedAt: now }),
    JSON.stringify({ version: CONSENT_VERSION + 1, externalMedia: true, decidedAt: now }),
    JSON.stringify({ version: CONSENT_VERSION, externalMedia: "true", decidedAt: now }),
    JSON.stringify({ version: CONSENT_VERSION, externalMedia: true, decidedAt: now + 1 }),
    JSON.stringify({ version: CONSENT_VERSION, externalMedia: true, decidedAt: 0 }),
  ]) {
    assert.equal(parseConsent(raw, now), null, raw);
  }
  assert.equal(youtubeEmbedUrl({ externalMedia: true }, video, now), null);
});

test("both affirmative and negative decisions expire at exactly 180 days and media stops", () => {
  assert.equal(CONSENT_MAX_AGE_MS, 180 * 24 * 60 * 60 * 1000);
  for (const externalMedia of [true, false]) {
    const record = createConsentRecord({ externalMedia }, now);
    assert.equal(isCurrentConsent(record, now + CONSENT_MAX_AGE_MS - 1), true);
    assert.equal(isCurrentConsent(record, now + CONSENT_MAX_AGE_MS), false);
    assert.equal(parseConsent(JSON.stringify(record), now + CONSENT_MAX_AGE_MS), null);
    assert.equal(youtubeEmbedUrl(record, video, now + CONSENT_MAX_AGE_MS), null);
  }
});

test("versioned provider is shared, synchronises tabs and checks expiry, with no legacy grant", () => {
  const provider = read("contexts/CookieConsentContext.tsx");
  const root = read("app/layout.tsx");
  assert.match(root, /<CookieConsentProvider>[\s\S]*?<CookieConsent \/>[\s\S]*?<\/CookieConsentProvider>/);
  assert.match(provider, /const raw = window.localStorage.getItem\(CONSENT_STORAGE_KEY\);\s*const record = parseConsent\(raw\)/);
  assert.match(provider, /if \(raw !== null && !record\) window.localStorage.removeItem\(CONSENT_STORAGE_KEY\)/);
  assert.match(provider, /window.localStorage.setItem\(CONSENT_STORAGE_KEY, JSON.stringify\(record\)\)/);
  assert.match(provider, /window.addEventListener\("storage", onStorage\)/);
  assert.match(provider, /window.addEventListener\("focus", checkExpiry\)/);
  assert.match(provider, /ready && isCurrentConsent\(decision\)/);
  assert.match(provider, /window.localStorage.removeItem\("cookieConsent"\)/);
  assert.match(provider, /deleteCookie\("cookieConsent"\)/);
  assert.doesNotMatch(provider, /localStorage.clear\(|clearAllCookies\(|window\.gtag|window\.fbq/);
});

test("banner gives equal reject/accept controls, optional setting defaults off, and supports reopening", () => {
  const banner = read("components/CookieConsent.tsx");
  assert.match(banner, /useState\(false\)/);
  assert.match(banner, /setExternalMedia\(consent\?\.externalMedia \?\? false\)/);
  assert.match(banner, /className=\{actionClass\} onClick=\{\(\) => savePreferences\(\{ externalMedia: false \}\)\}>Reject optional/);
  assert.match(banner, /className=\{actionClass\} onClick=\{\(\) => savePreferences\(\{ externalMedia: true \}\)\}>Accept all/);
  assert.match(banner, /savePreferences\(\{ externalMedia \}\)/);
  assert.match(banner, /if \(!ready \|\| \(consent && !settingsOpen\)\) return null/);
  assert.match(banner, /href="\/cookie-policy"/);
  assert.match(banner, /max-h-\[75dvh\] overflow-y-auto/);
  assert.doesNotMatch(banner, /getCookie\(|setCookie\(/);
});

test("both active embeds go through the conditional consent component; no eager iframe or thumbnail", () => {
  const component = read("components/legal/ConsentVideo.tsx");
  const gate = component.indexOf("if (!src)");
  const iframe = component.indexOf("<iframe");
  assert.ok(gate >= 0 && iframe > gate);
  assert.match(component, /const src = youtubeEmbedUrl\(consent, videoId\)/);
  assert.match(component, /if \(!src\) \{[\s\S]*?return \([\s\S]*?Cookie settings[\s\S]*?\);\s*\}/);
  assert.match(component, /<iframe\s+src=\{src\}/);
  assert.doesNotMatch(component, /<img|<Image|rel="preconnect"|https:\/\/www.youtube.com\/embed\//);
  for (const [file, id] of [
    ["app/career-development/page.tsx", "9uZK7zWObdY"],
    ["app/corporate-consultancy/page.tsx", "jw-i1qjAOt8"],
  ]) {
    const source = read(file);
    assert.ok(source.includes('videoId="' + id + '"'), file);
    assert.doesNotMatch(source, /<iframe|youtube\.com\/embed/);
  }
});

test("Stripe import is side-effect-free until explicit loader, not gated by media consent", () => {
  const helper = read("lib/stripe.ts");
  const form = read("components/StripePaymentForm.tsx");
  const checkout = read("components/CheckoutPage.tsx");
  for (const source of [helper, form]) {
    assert.match(source, /from "@stripe\/stripe-js\/pure"/);
    assert.doesNotMatch(source, /from "@stripe\/stripe-js";|useCookieConsent/);
  }
  assert.match(helper, /export function getStripe\(\) \{\s*return loadStripe\(/);
  assert.match(form, /const elementsStripe = useMemo\(\(\) => \{[\s\S]*?return loadStripe\(/);
  assert.match(checkout, /\{clientSecret && \([\s\S]*?<StripePaymentForm/);
});

test("cookie policy and settings reachable from full, compact and dashboard navigation", () => {
  for (const file of ["components/Footer.tsx", "components/legal/LegalNavigation.tsx", "app/dashboard/privacy/page.tsx"]) {
    const source = read(file);
    assert.match(source, /\/cookie-policy/, file);
    assert.match(source, /<CookieSettingsButton\b/, file);
  }
  assert.match(read("components/legal/CookieSettingsButton.tsx"), /onClick=\{openSettings\}/);
  assert.match(read("app/cookie-policy/page.tsx"), /<CookieSettingsButton\b/);
  assert.match(read("app/sitemap.ts"), /\$\{BASE_URL\}\/cookie-policy/);
  for (const name of ["token", "refreshToken", "userData", "userId", "YouTube", "Stripe", "local storage"]) {
    assert.ok(read("app/cookie-policy/page.tsx").includes(name), name);
  }
});

test("unneeded sidebar cookie and empty cart storage writes are removed without gating requested features", () => {
  assert.doesNotMatch(read("components/ui/sidebar.tsx"), /document\.cookie|sidebar_state/);
  const cart = read("contexts/CartContext.tsx");
  assert.match(cart, /if \(!cartLoaded\) return/);
  assert.match(cart, /if \(cartItems.length\) localStorage.setItem\("cart", JSON.stringify\(cartItems\)\)/);
  assert.match(cart, /else localStorage.removeItem\("cart"\)/);
  assert.doesNotMatch(cart, /useCookieConsent/);
  assert.doesNotMatch(read("lib/cookies.ts"), /useCookieConsent/);
});
