const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("contact phone link and displayed number agree", () => {
  const contact = read("components/ContactUsPage/ContactForm.tsx");
  const phone = contact.match(/href="tel:(\+\d+)"[^>]*>\s*([+\d ]+)\s*<\/Link>/);
  assert.ok(phone, "Expected an accessible telephone link with visible number");
  assert.equal(phone[1], "+447848829768");
  assert.equal(phone[2].replaceAll(" ", ""), phone[1]);
  assert.doesNotMatch(contact, /tel:\+442071234567/);
  assert.match(contact, /href="https:\/\/wa\.me\/447848829768"/);
  // The separate operational address is deliberately unchanged.
  assert.match(contact, /3 Cavendish Court, S Parade/);
  assert.match(contact, /DN11 2DJ, Doncaster/);
});

test("footer has legal and career links, no inactive FAQ, and dynamic copyright", () => {
  const footer = read("components/Footer.tsx");
  assert.match(footer, /href="\/career-development"[^>]*>\s*Career Development\s*<\/Link>/);
  assert.doesNotMatch(footer, /career-developement|Career Developement/);
  const legal = footer.match(/<nav aria-label="Legal Links"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(legal);
  assert.match(legal, /href="\/privacy-policy"/);
  assert.match(legal, /href="\/terms-conditions"/);
  assert.doesNotMatch(legal, /href="#"|FAQs/);
  assert.match(footer, /const currentYear = new Date\(\)\.getFullYear\(\)/);
  assert.match(footer, /© \{currentYear\} TechEdu Solution Ltd\. All rights reserved\./);
  assert.match(footer, /Registered in England and Wales, company number 16449329\./);
  assert.match(footer, /Registered office: Workhere 4, Cavendish Court, South Parade,\s*Doncaster, DN1 2DJ\./);
});

test("legacy route has permanent redirects for both slash variants to the existing route", async () => {
  const config = require(path.join(root, "next.config.js"));
  const redirects = await config.redirects();
  for (const source of ["/career-developement", "/career-developement/"]) {
    assert.deepEqual(redirects.find((redirect) => redirect.source === source), {
      source,
      destination: "/career-development",
      permanent: true,
    });
  }
  assert.ok(!redirects.some((redirect) => redirect.source === "/career-development"));
  assert.ok(fs.existsSync(path.join(root, "app/career-development/page.tsx")));
});
