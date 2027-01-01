const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('homepage tools use real destinations and one accessible action', () => {
  const source = read('components/HomePage/SmartToolsSection.tsx');
  assert.match(source, /url: "\/tools\/scholarship-coach"/);
  assert.match(source, /id="smart-tools"/);
  assert.match(source, /aria-labelledby="smart-tools-heading"/);
  assert.match(source, /id="smart-tools-heading"/);
  assert.doesNotMatch(source, /<button\b/);
  assert.match(source, /<Link href=\{tool.url\} aria-label=/);
});
test('contact and homepage discovery shortcuts lead to booking', () => {
  const contact = read('components/ContactUsPage/QuickNavigationLink.tsx');
  for (const route of ['/free-consultation', '/#smart-tools', '/pricing']) {
    assert.ok(contact.includes('"' + route + '"'), route);
  }
  assert.doesNotMatch(contact, /href: "\/(?:book-call|tools|services)"/);
  assert.doesNotMatch(contact, /<Link[^>]*>\s*<button/);
  assert.match(read('components/HomePage/NotSureWhereToBegin.tsx'), /href="\/free-consultation"/);
});
test('pricing support links match their labels and published address', () => {
  const source = read('app/pricing/PricingContent.tsx');
  assert.match(source, /href="mailto:info@techedusolution.com"[\s\S]{0,250}info@techedusolution.com/);
  assert.match(source, /href: "\/free-consultation"/);
  assert.match(source, /text: "Contact Us", href: "\/contact"/);
  assert.doesNotMatch(source, /Browse FAQs|Chat With Us/);
});
test('training links use actual individual and certifications routes', () => {
  for (const route of ['page.tsx', 'individual/page.tsx', 'teams/page.tsx']) {
    const source = read('app/training/' + route);
    assert.match(source, /href="\/training\/certifications"/);
    assert.doesNotMatch(source, /"\/training\/(individuals|certification)"/);
  }
  for (const route of ['page.tsx', 'teams/page.tsx']) {
    assert.match(read('app/training/' + route), /href="\/training\/certifications#faq-heading"/);
  }
  const certificates = read('app/training/certifications/page.tsx');
  assert.match(certificates, /<FAQAccordion/);
  assert.match(certificates, /href="\/training\/catalog"/);
  assert.match(certificates, /href="\/contact"/);
  assert.doesNotMatch(certificates, /href="\/(verify-certificate|sample-validation-report|support\/verification)"/);
});
test('career tool shortcuts work and coming-soon actions are noninteractive', () => {
  const career = read('app/career-connect/page.tsx');
  assert.match(career, /href="\/register"/);
  assert.match(career, /url: "\/career-development"/);
  for (const source of [career, read('app/career-connect/graduates/page.tsx')]) {
    assert.match(source, /url: "\/tools\/cv-builder"/);
    assert.match(source, /url: null,\s*action: "Coming Soon"/);
    assert.match(source, /\{item.url \? \(\s*<Link/);
    assert.doesNotMatch(source, /url: "#"|\/create-resume|\/employers\/register/);
  }
});
test('other public shortcuts do not advertise nonfunctional actions', () => {
  assert.match(read('components/AcademicServices/SmartToolsToAccelerate.tsx'), /url: "\/tools\/cv-builder"/);
  assert.match(read('components/AboutUsPage/ExploreMore.tsx'), /text: "Partner with Us", urlpath: "\/contact"/);
  const cv = read('app/tools/cv-builder/page.tsx');
  assert.match(cv, /href: "#rate-my-cv"/);
  assert.match(cv, /id="rate-my-cv"/);
  assert.doesNotMatch(read('app/tools/scholarship-coach/page.tsx'), /href[=:]\s*"#"/);
  assert.doesNotMatch(read('app/not-found.tsx'), /support@techedu\.com/);
});
test('checkout storage added in FE-009 is described in the technical cookie inventory', () => {
  for (const name of ['app/cookie-policy/page.tsx', 'docs/cookie-audit.md']) {
    assert.match(read(name), /checkout\.pendingPayment/);
    assert.match(read(name), /session|sessionStorage/);
  }
});
