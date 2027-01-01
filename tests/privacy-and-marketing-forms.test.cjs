const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  CONTACT_PRIVACY_TEXT,
  CONTACT_MARKETING_TEXT,
  contactConsentFields,
} = require("../lib/privacy/contactConsent.ts");

const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const submittedAt = new Date("2027-01-01T08:30:00.000Z");

test("an enquiry can be submitted without marketing consent and records an explicit false", () => {
  assert.deepEqual(contactConsentFields(true, false, submittedAt), {
    privacy_acknowledged: "true",
    privacy_acknowledgement_text: "I have read the Privacy Policy",
    privacy_notice_url: "/privacy-policy",
    marketing_opt_in: "false",
    marketing_consent_text: "I would like to receive marketing emails from TechEdu Solution Ltd.",
    submit_date: "2027-01-01T08:30:00.000Z",
  });
});

test("affirmative marketing choice is serialized independently", () => {
  const fields = contactConsentFields(true, true, submittedAt);
  assert.equal(fields.marketing_opt_in, "true");
  assert.equal(fields.privacy_acknowledged, "true");
  assert.equal(fields.marketing_consent_text, CONTACT_MARKETING_TEXT);
  assert.equal(fields.privacy_acknowledgement_text, CONTACT_PRIVACY_TEXT);
  assert.throws(() => contactConsentFields(false, true, submittedAt), /Privacy acknowledgement is required/);
  assert.throws(() => contactConsentFields(false, false, submittedAt), /Privacy acknowledgement is required/);
});

test("contact form has an independent optional unchecked marketing checkbox and required linked acknowledgement", () => {
  const form = read("components/ContactUsPage/ContactForm.tsx");
  assert.match(form, /\[privacyAcknowledged, setPrivacyAcknowledged\] = useState\(false\)/);
  assert.match(form, /\[marketingOptIn, setMarketingOptIn\] = useState\(false\)/);
  const privacy = form.match(/<input\s+id="agree"[\s\S]*?\/>/)[0];
  const marketing = form.match(/<input\s+id="marketing-opt-in"[\s\S]*?\/>/)[0];
  assert.match(privacy, /required/);
  assert.match(privacy, /checked=\{privacyAcknowledged\}/);
  assert.match(marketing, /checked=\{marketingOptIn\}/);
  assert.doesNotMatch(marketing, /required|defaultChecked|name=/);
  assert.match(form, /I have read the\{" "\}\s*<Link href="\/privacy-policy"/);
  assert.match(form, /\{CONTACT_MARKETING_TEXT\} \(Optional\)/);
  assert.match(form, /disabled=\{loading \|\| !privacyAcknowledged\}/);
  assert.match(form, /setPrivacyAcknowledged\(false\);\s*setMarketingOptIn\(false\);/);
  assert.doesNotMatch(form, /I agree to TechEdu Solution's data policy/);
});

test("actual EmailJS form contains all metadata, while preserving enquiry and attachment fields", () => {
  const form = read("components/ContactUsPage/ContactForm.tsx");
  const template = read("EMAILJS_TEMPLATE_SETUP.md");
  const config = read("lib/emailjs-config.ts");
  for (const key of Object.keys(contactConsentFields(true, false, submittedAt))) {
    assert.equal(form.split('name="' + key + '"').length - 1, 1, key);
    assert.ok(template.includes("{{" + key + "}}"), key);
    assert.ok(config.includes(key + ': "' + key + '"'), key);
  }
  for (const key of ["user_name", "user_email", "user_phone", "subject", "user_role", "message", "user_file", "agree"]) {
    assert.ok(form.includes('name="' + key + '"'), key);
  }
  assert.match(form, /contactConsentFields\(privacyAcknowledged, marketingOptIn, new Date\(\)\)/);
  assert.match(form, /form\.elements\.namedItem\(name\)/);
  assert.match(form, /input\.value = value;[\s\S]*?emailjs\.sendForm\([\s\S]*?\bform,/);
  assert.doesNotMatch(form, /new FormData\(/);
});

test("registration and all five onboarding roles distinguish privacy information from agreement to terms", () => {
  const pages = [
    "components/RegisterForm.tsx",
    "components/Onboarding/steps/student/StudentStep7ReferralConsent.tsx",
    "components/Onboarding/steps/tech-professional/Step7ConsentReferral.tsx",
    "components/Onboarding/steps/institution/Step6TermsConsent.tsx",
    "components/Onboarding/steps/recruiter/RecruiterStep6TermsConsent.tsx",
    "components/Onboarding/steps/team-tech-professional/Step7ConsentSubmission.tsx",
  ];
  for (const page of pages) {
    const source = read(page);
    assert.match(source, /have read the|have read our/, page);
    assert.match(source, /href="\/privacy-policy"|<LegalNoticeLinks includeTerms/, page);
  }
  assert.match(read("components/Onboarding/IndividualTechProfessional.tsx"), /subscribeToAlerts: false/);
});

test("newsletter retains its privacy link without accepting submissions before integration", () => {
  const source = read("components/HomePage/NewsletterFooter.tsx");
  assert.match(source, /<LegalNoticeLinks \/>/);
  assert.match(source, /onSubmit=\{\(event\) => event\.preventDefault\(\)\}/);
  assert.match(source, /type="email"[\s\S]*?disabled/);
  assert.match(source, /type="submit"\s+disabled/);
  assert.match(source, /Newsletter subscriptions are temporarily unavailable/);
});

test("checkout and booking retain informational privacy links", () => {
  assert.match(read("components/CheckoutPage.tsx"), /<LegalNoticeLinks includeTerms \/>/);
  assert.match(read("components/Booking.tsx"), /<LegalNoticeLinks/);
  assert.match(read("components/FreeBookingModal.tsx"), /<LegalNoticeLinks/);
});
