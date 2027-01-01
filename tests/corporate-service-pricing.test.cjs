const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  CORPORATE_PRODUCT_TYPE,
  CORPORATE_ENQUIRY_HREF,
  DIAGNOSTIC_PENDING_TEXT,
  getCorporatePricePresentation,
  isDiagnosticPricePending,
  formatCorporatePriceAmount,
} = require("../lib/pricing/corporatePresentation.ts");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const product = (slug, basePrice, service) => ({
  slug, service, productType: CORPORATE_PRODUCT_TYPE,
  price: basePrice, currency: "gbp",
  pricing: { model: "one_time", priceBasis: "flat", basePrice, currency: "gbp" },
});

const fixtures = [
  ["decision-leadership-workshop", 3500, "From", "per team"],
  ["corporate-leadership-management-training", 2750, "", "per team"],
  ["board-ai-decision-briefing", 2500, "", ""],
  ["ai-governance-implementation-sprint", 12000, "From", "per AI workflow"],
  ["ai-governance-training-for-organisations", 1500, "From", "per team"],
  ["ai-decision-gap-keynote", 5000, "From", "UK in-person keynote"],
  ["ai-enable-ba--teams-training", 1500, "", ""],
];

test("seven reviewed fixed-fee corporate offers use correct price wording without changing amounts", () => {
  for (const [slug, amount, prefix, suffix] of fixtures) {
    const input = product(slug, amount);
    const before = structuredClone(input);
    assert.deepEqual(getCorporatePricePresentation(input), { kind: "amount", prefix, suffix }, slug);
    assert.deepEqual(input, before, slug + " preserves billing fields");
    assert.equal(formatCorporatePriceAmount(amount, "gbp"), "£" + amount.toLocaleString("en-GB"));
  }
});

test("decision leadership, AI governance and keynote from rates retain API amounts, not hardcoded tariffs", () => {
  const input = product("decision-leadership-workshop", 4321);
  const result = getCorporatePricePresentation(input);
  assert.equal(result.prefix, "From");
  assert.equal(result.suffix, "per team");
  assert.equal(formatCorporatePriceAmount(input.pricing.basePrice, "gbp"), "£4,321");
  assert.equal(formatCorporatePriceAmount(1234.5, "gbp"), "£1,234.5");
  const source = read("lib/pricing/corporatePresentation.ts");
  for (const [_, amount] of fixtures) assert.doesNotMatch(source, new RegExp("\\b" + amount + "\\b"), String(amount));
});

test("diagnostic hides public pricing and inaccurate service content, never becomes a free service", () => {
  const input = product("ai-decision-gap-diagnostic", 5000, "AI Decision Gap Diagnostic");
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "enquiry", hideDescription: true });
  input.pricing.model = "free";
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "enquiry", hideDescription: true });
  assert.equal(isDiagnosticPricePending({ productType: CORPORATE_PRODUCT_TYPE, title: " AI Decision Gap Diagnostic " }), true);
  assert.equal(isDiagnosticPricePending({ productType: CORPORATE_PRODUCT_TYPE, title: "Conference Keynote Speaking | The AI Decision Gap" }), false);
  assert.equal(isDiagnosticPricePending({ productType: "Training & Certification", title: "AI Decision Gap Diagnostic" }), false);
  assert.equal(CORPORATE_ENQUIRY_HREF, "/contact#contact-form");
  assert.doesNotMatch(DIAGNOSTIC_PENDING_TEXT, /£|keynote/i);
});

test("the verified consulting subscription keeps actual cadence with no unsupported per-person label", () => {
  const input = product("business-analysis-project-delivery-consulting", 500);
  input.pricing.model = "subscription";
  input.pricing.interval = "day";
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "amount", prefix: "", suffix: "/ day" });
  input.pricing.intervalCount = 2;
  assert.equal(getCorporatePricePresentation(input).suffix, "/ 2 days");
});

test("unreviewed corporate flat fees are amount only; team tier totals and free retain distinct labels", () => {
  const input = product("new-unknown-service", 1000);
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "amount", prefix: "", suffix: "" });
  input.pricing.priceBasis = "per_unit";
  input.pricing.tierType = "volume";
  assert.equal(getCorporatePricePresentation(input).suffix, "team total");
  input.pricing.tierType = "stairstep";
  assert.equal(getCorporatePricePresentation(input).suffix, "flat band total");
  input.pricing.model = "free";
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "free" });
});

test("known fixed-fee presentation fails closed if billing model or amount no longer matches", () => {
  const input = product("board-ai-decision-briefing", 2500);
  input.pricing.priceBasis = "per_unit";
  assert.deepEqual(getCorporatePricePresentation(input), { kind: "enquiry", hideDescription: false });
  input.pricing.priceBasis = "flat";
  input.pricing.model = "subscription";
  assert.equal(getCorporatePricePresentation(input).kind, "enquiry");
  input.pricing.model = "one_time";
  input.pricing.basePrice = NaN;
  assert.equal(getCorporatePricePresentation(input).kind, "enquiry");
  input.pricing = null;
  assert.equal(getCorporatePricePresentation(input).kind, "enquiry");
});

test("exact title fallback works for verified products, never changes other product types", () => {
  const input = product(undefined, 3500, " Decision Leadership Advisory & Workshops ");
  assert.equal(getCorporatePricePresentation(input).suffix, "per team");
  input.productType = "Training & Certification";
  assert.equal(getCorporatePricePresentation(input), null);
  input.productType = CORPORATE_PRODUCT_TYPE;
  input.service = "Advanced Decision Leadership Advisory & Workshops";
  assert.equal(getCorporatePricePresentation(input).suffix, "");
});

test("catalogue and product detail use the same display component and enquiry guard, keeping existing price calculator", () => {
  for (const file of ["components/CatalogPage.tsx", "app/training/catalog/[slug]/ProductPageClient.tsx"]) {
    const source = read(file);
    assert.match(source, /getCorporatePricePresentation\(product\)/);
    assert.match(source, /<CorporateServicePrice presentation=\{corporatePrice\} amount=\{displayAmount\} originalAmount=\{originalAmount\}/);
    assert.match(source, /teamAwareDisplayAmount\(/);
    assert.match(source, /href=\{CORPORATE_ENQUIRY_HREF\}/);
    assert.match(source, /DIAGNOSTIC_PENDING_TEXT/);
  }
  assert.match(read("components/CatalogPage.tsx"), /if \(getCorporatePricePresentation\(product\)\?\.kind === "enquiry"\) return/);
  assert.match(read("app/training/catalog/[slug]/ProductPageClient.tsx"), /if \(enquiryOnly\) return/);
  const component = read("components/CorporateServicePrice.tsx");
  assert.match(component, /presentation.kind === "enquiry"[\s\S]*?Contact us for pricing/);
  assert.match(component, /formatCorporatePriceAmount\(amount, currency\)/);
  assert.match(component, /presentation.suffix &&/);
});

test("hidden prices are omitted from structured data, and stale diagnostic baskets cannot start checkout", () => {
  const page = read("app/training/catalog/[slug]/page.tsx");
  const cart = read("contexts/CartContext.tsx");
  assert.match(page, /!enquiryOnly && \{ offers:/);
  assert.match(page, /hideDescription \? DIAGNOSTIC_PENDING_TEXT/);
  assert.match(cart, /parsed.filter\(\(item: CartItem\) => !isDiagnosticPricePending\(item\)\)/);
  assert.match(cart, /if \(isDiagnosticPricePending\(item\)\) \{[\s\S]*?return;/);
  const checkout = read("components/CheckoutPage.tsx");
  assert.match(checkout, /cartItems.find\(\(ci\) => ci.id === selected\[0\].itemId\)/);
  assert.match(checkout, /if \(!selectedItem \|\| !action\)/);
  const booking = read("components/Booking.tsx");
  assert.match(booking, /if \(diagnosticPricePending\) \{[\s\S]*?return;[\s\S]*?postApiRequest\(/);
});

test("audit records the admin/API limitations and pending duration without changing the billing schema", () => {
  const doc = read("docs/corporate-pricing-audit.md");
  assert.match(doc, /TechEdu-Solution-Admin/);
  assert.match(doc, /UNIT_NAME_ENUM person\/team/);
  assert.match(doc, /three vs twelve days/);
  assert.match(doc, /server-side unpublishing or purchase prohibition/);
  assert.match(read("lib/constants/pricing.ts"), /export type UnitType = "team" \| "person"/);
});
