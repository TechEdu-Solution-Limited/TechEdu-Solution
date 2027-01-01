const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("copyright and existing terms share the preserved document and original date", () => {
  const copyright = read("app/copyright-and-licensing/page.tsx");
  const terms = read("app/terms-conditions/page.tsx");
  const shared = read("components/legal/CopyrightAndTermsContent.tsx");
  assert.match(copyright, /<CopyrightAndTermsContent \/>/);
  assert.match(terms, /<CopyrightAndTermsContent heading="Terms of Use for Training & Digital Products"/);
  assert.match(shared, /Last Updated: May 2025/);
  for (const id of ["copyright-notice", "ownership", "license-to-use", "restrictions", "attribution", "disclaimer", "enforcement", "licensing"]) {
    assert.ok(shared.includes('id="' + id + '"'), id + " section preserved");
  }
  assert.match(shared, /All training content, resources, slide decks, videos,/);
  assert.match(shared, /For corporate licensing, multi-user access, or resell/);
  assert.match(shared, /aria-expanded=\{showMobileToc\}/);
});

test("privacy holding page is separate, clearly pending, and excluded from search indexing", () => {
  const privacy = read("app/privacy-policy/page.tsx");
  assert.match(privacy, /Privacy notice awaiting publication/);
  assert.doesNotMatch(privacy, /No part of this publication may be reproduced/);
  assert.match(privacy, /href="\/copyright-and-licensing"/);
  assert.match(privacy, /href="mailto:info@techedusolution.com"/);
  assert.match(read("app/privacy-policy/layout.tsx"), /robots: \{ index: false, follow: true \}/);
  const sitemap = read("app/sitemap.ts");
  assert.match(sitemap, /BASE_URL\}\/copyright-and-licensing/);
  assert.doesNotMatch(sitemap, /url: .\$\{BASE_URL\}\/privacy-policy/);
});

test("old legal links resolve to existing canonical routes, including trailing slashes", async () => {
  const config = require(path.join(root, "next.config.js"));
  const redirects = await config.redirects();
  for (const [source, destination] of [
    ["/privacy", "/privacy-policy"], ["/privacy/", "/privacy-policy"],
    ["/terms", "/terms-conditions"], ["/terms/", "/terms-conditions"],
  ]) {
    assert.deepEqual(redirects.find((r) => r.source === source), { source, destination, permanent: true });
    assert.ok(fs.existsSync(path.join(root, "app", destination.slice(1), "page.tsx")));
  }
  for (const form of [
    "components/RegisterForm.tsx",
    "components/Onboarding/steps/student/StudentStep7ReferralConsent.tsx",
    "components/Onboarding/steps/tech-professional/Step7ConsentReferral.tsx",
  ]) {
    const source = read(form);
    assert.match(source, /href="\/privacy-policy"/);
    assert.match(source, /href="\/terms-conditions"/);
    assert.doesNotMatch(source, /href="\/(?:privacy|terms)"/);
  }
});

test("collection forms include legal links without modifying their submission contracts", () => {
  const links = read("components/legal/LegalNoticeLinks.tsx");
  assert.match(links, /href="\/privacy-policy" target="_blank" rel="noopener noreferrer"/);
  assert.match(links, /href="\/terms-conditions" target="_blank" rel="noopener noreferrer"/);
  assert.match(read("components/ContactUsPage/ContactForm.tsx"), /href="\/privacy-policy" target="_blank" rel="noopener noreferrer"/);
  for (const form of [
    "components/HomePage/NewsletterFooter.tsx",
    "components/FreeBookingModal.tsx",
    "components/CheckoutPage.tsx",
    "components/Booking.tsx",
    "components/Onboarding/steps/team-tech-professional/Step7ConsentSubmission.tsx",
    "app/career-connect/list-jobs/[id]/apply/page.tsx",
    "app/career-connect/list-jobs/[id]/page.tsx",
    "app/dashboard/jobs/[id]/apply/page.tsx",
    "app/dashboard/jobs/[id]/page.tsx",
    "app/dashboard/privacy/page.tsx"
  ]) {
    assert.match(read(form), /<LegalNoticeLinks\b/, form);
  }
});

test("legal navigation is available from shared footer, compact footer and dashboard", () => {
  const footer = read("components/Footer.tsx");
  assert.match(footer, /href="\/copyright-and-licensing"/);
  assert.match(footer, /id="registered-company-information"/);
  assert.match(footer, /if \(shouldHideHeader\) \{[\s\S]*?<LegalNavigation\b/);
  assert.match(read("components/SidebarLayout.tsx"), /<SidebarFooter[\s\S]*?<LegalNavigation\b/);
  const navigation = read("components/legal/LegalNavigation.tsx");
  for (const href of ["/privacy-policy", "/terms-conditions", "/copyright-and-licensing", "/contact#registered-company-information"]) {
    assert.ok(navigation.includes('href: "' + href + '"'), href);
  }
});
