const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const {
  CONTACT_ATTACHMENT_MAX_BYTES,
  CONTACT_ATTACHMENT_ACCEPT,
  validateContactAttachment,
  validateContactFields,
  ContactEmailUnavailableError,
  sendConfiguredContactForm,
  createContactSubmissionLock,
} = require("../lib/contact/enquiry.ts");

const read = (file) => readFileSync(path.join(__dirname, "..", file), "utf8");
const file = (name, type, size = 1024) => ({ name, type, size });
const valid = {
  user_name: "Synthetic QA",
  user_email: "qa@example.invalid",
  user_phone: "",
  subject: "Test",
  user_role: "student",
  message: "Synthetic enquiry test.",
};

test("optional attachment and all existing advertised formats pass validation", () => {
  assert.equal(validateContactAttachment(null), null);
  assert.equal(CONTACT_ATTACHMENT_ACCEPT, ".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png");
  for (const [name, mime] of [
    ["TEST.PDF", "application/pdf"],
    ["test.doc", "application/msword"],
    ["test.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ["test.txt", "text/plain"],
    ["test.jpg", "image/jpeg"],
    ["test.jpeg", "image/jpeg"],
    ["test.png", "image/png"],
  ]) {
    assert.equal(validateContactAttachment(file(name, mime)), null, name);
  }
});

test("advertised file limit is enforced at the boundary and rejects empty files", () => {
  assert.equal(CONTACT_ATTACHMENT_MAX_BYTES, 5 * 1024 * 1024);
  assert.equal(validateContactAttachment(file("test.pdf", "application/pdf", CONTACT_ATTACHMENT_MAX_BYTES)), null);
  assert.match(validateContactAttachment(file("test.pdf", "application/pdf", CONTACT_ATTACHMENT_MAX_BYTES + 1)), /5 MB/);
  assert.match(validateContactAttachment(file("empty.pdf", "application/pdf", 0)), /empty/);
  assert.match(validateContactAttachment(file("invalid.pdf", "application/pdf", NaN)), /empty/);
});

test("unsupported files and known MIME mismatches are rejected, generic browser MIME is allowed with valid extension", () => {
  for (const name of ["test.exe", "test.pdf.exe", "no-extension", "test.zip", "test.__proto__"]) {
    assert.match(validateContactAttachment(file(name, "")), /Choose a PDF/);
  }
  assert.match(validateContactAttachment(file("test.pdf", "image/png")), /does not match/);
  assert.match(validateContactAttachment(file("test.txt", "text/html")), /does not match/);
  assert.equal(validateContactAttachment(file("test.pdf", "")), null);
  assert.equal(validateContactAttachment(file("test.doc", "application/octet-stream")), null);
  assert.equal(validateContactAttachment(file("test.docx", "application/zip")), null);
});

test("enquiry required values cannot be whitespace-only, with existing length limits", () => {
  assert.equal(validateContactFields(valid), null);
  for (const field of ["user_name", "user_email", "subject", "user_role", "message"]) {
    assert.notEqual(validateContactFields({ ...valid, [field]: "   " }), null, field);
  }
  assert.match(validateContactFields({ ...valid, subject: "x".repeat(101) }), /100 characters/);
  assert.match(validateContactFields({ ...valid, message: "x".repeat(1001) }), /1000 characters/);
  assert.equal(validateContactFields({ ...valid, subject: "x".repeat(100), message: "x".repeat(1000) }), null);
});

test("optional phone permits UK and international formatting without requiring a phone", () => {
  for (const phone of ["", "  ", "+44 7848 829768", "(0123) 456-7890", "+234 801 234 5678"]) {
    assert.equal(validateContactFields({ ...valid, user_phone: phone }), null, phone);
  }
  for (const phone of ["ABC", "++", "----", "12abc3"]) {
    assert.match(validateContactFields({ ...valid, user_phone: phone }), /phone number/);
  }
});

const config = { SERVICE_ID: "test-service", TEMPLATE_ID: "test-template", PUBLIC_KEY: "test-public-key" };

test("configured EmailJS transport receives the original form including attachment and no new recipient", async () => {
  const form = { ...valid, user_file: new File(["synthetic"], "sample.txt", { type: "text/plain" }), marketing_opt_in: "false" };
  let calls = 0;
  await sendConfiguredContactForm(config, form, async (service, template, actualForm, options) => {
    calls++;
    assert.equal(service, config.SERVICE_ID);
    assert.equal(template, config.TEMPLATE_ID);
    assert.equal(actualForm, form);
    assert.equal(await actualForm.user_file.text(), "synthetic");
    assert.deepEqual(options, { publicKey: config.PUBLIC_KEY });
    assert.equal(actualForm.marketing_opt_in, "false");
    return { status: 200 };
  });
  assert.equal(calls, 1);
});

test("missing EmailJS configuration never invokes transport", async () => {
  for (const key of Object.keys(config)) {
    for (const value of [undefined, "", "   "]) {
      let called = false;
      await assert.rejects(sendConfiguredContactForm({ ...config, [key]: value }, {}, async () => {
        called = true;
        return { status: 200 };
      }), ContactEmailUnavailableError);
      assert.equal(called, false);
    }
  }
});

test("provider failure or non-success stays an error and is never retried automatically", async () => {
  let calls = 0;
  await assert.rejects(sendConfiguredContactForm(config, {}, async () => {
    calls++;
    return { status: 429 };
  }), /did not confirm/);
  await assert.rejects(sendConfiguredContactForm(config, {}, async () => {
    calls++;
    throw new Error("Network failed");
  }), /Network failed/);
  assert.equal(calls, 2);
});

test("synchronous single-flight lock prevents duplicate submissions and allows later retry", () => {
  const lock = createContactSubmissionLock();
  assert.equal(lock.acquire(), true);
  assert.equal(lock.acquire(), false);
  assert.equal(lock.acquire(), false);
  lock.release();
  assert.equal(lock.acquire(), true);
  lock.release();
});

test("actual form wires attachment, native validation, accessible feedback and success-only reset", () => {
  const form = read("components/ContactUsPage/ContactForm.tsx");
  assert.match(form, /name="user_file"\s+accept=\{CONTACT_ATTACHMENT_ACCEPT\}/);
  assert.match(form, /encType="multipart\/form-data"/);
  assert.match(form, /onChange=\{\(event\) => checkAttachment\(event.currentTarget\)\}/);
  assert.match(form, /fileRef.current && !checkAttachment\(fileRef.current\)/);
  assert.match(form, /form.reportValidity\(\)/);
  assert.match(form, /input.setCustomValidity\(error \|\| ""\)/);
  assert.match(form, /id="attachment-error" role="alert"/);
  assert.match(form, /Remove attachment/);
  assert.match(form, /submissionLock.current.acquire\(\)/);
  assert.match(form, /await sendConfiguredContactForm[\s\S]*?form.reset\(\);[\s\S]*?catch \(error\)/);
  const failure = form.split("} catch (error) {")[1].split("} finally {")[0];
  assert.doesNotMatch(failure, /reset\(|setPrivacyAcknowledged\(false\)|setMarketingOptIn\(false\)/);
  assert.match(form, /finally \{\s*submissionLock.current.release\(\)/);
  assert.match(form, /role="status"/);
  assert.match(form, /mailto:info@techedusolution.com/);
  assert.match(form, /w-full max-w-\[400px\]/);
  assert.doesNotMatch(form, /pattern="/);
});

test("other enquiry entry points remain separate and actual recipient/attachment verification is documented", () => {
  const doc = read("docs/enquiry-form-audit.md");
  assert.match(doc, /not proof/);
  assert.match(doc, /Form File Attachment/);
  assert.match(doc, /plan-specific attachment limits/);
  assert.match(read("components/ContactUsPage/PartnerHiringInquiries.tsx"), /mailto:info@techedusolution.com/);
  assert.match(read("components/FreeBookingModal.tsx"), /postApiRequest<any>\("\/api\/free-booking", formData\)/);
  assert.match(read("components/HomePage/NewsletterFooter.tsx"), /Newsletter subscriptions are temporarily unavailable/);
});
