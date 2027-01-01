const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { startCatalogRequest, extractCatalogList, CATALOG_REQUEST_TIMEOUT_MS } = require("../lib/catalog/request.ts");
const { resolvePricingTab, PRODUCT_TYPE_MAPPING } = require("../lib/constants/productTypes.ts");

const read = (file) => readFileSync(path.join(__dirname, "..", file), "utf8");
const product = { _id: "fixture", service: "Example service", pricing: { model: "one_time", basePrice: 500 } };

test("catalogue success returns the current server prices and pagination unchanged", async () => {
  const response = { data: { data: { products: [product], pagination: { totalItems: 25, totalPages: 3 } } } };
  const { promise } = startCatalogRequest(async (signal) => {
    assert.equal(signal.aborted, false);
    return response;
  }, 100);
  assert.deepEqual(extractCatalogList(await promise, 12), { items: [product], total: 25, pages: 3 });
  assert.equal(product.pricing.basePrice, 500);
});

test("a stalled catalogue request settles within its deadline and aborts the underlying fetch", async () => {
  let signal;
  const { promise } = startCatalogRequest((s) => {
    signal = s;
    return new Promise(() => {});
  }, 15);
  await assert.rejects(promise, /too long/);
  assert.equal(signal.aborted, true);
  assert.equal(CATALOG_REQUEST_TIMEOUT_MS, 15000);
});

test("cancelled requests cannot deliver late stale results", async () => {
  let complete;
  let signal;
  const old = startCatalogRequest((s) => {
    signal = s;
    return new Promise((resolve) => { complete = resolve; });
  }, 1000);
  await Promise.resolve();
  assert.equal(typeof complete, "function");
  old.cancel();
  complete({ products: ["stale"] });
  await assert.rejects(old.promise, /cancelled/);
  assert.equal(signal.aborted, true);
  const latest = startCatalogRequest(async () => ({ products: [product] }), 100);
  assert.deepEqual((await latest.promise).products, [product]);
});

test("network failure is propagated and a manual retry can recover independently", async () => {
  const first = startCatalogRequest(async () => { throw new Error("network failure"); }, 100);
  await assert.rejects(first.promise, /network failure/);
  const retry = startCatalogRequest(async () => ({ data: { products: [product] } }), 100);
  assert.deepEqual(extractCatalogList(await retry.promise, 12).items, [product]);
});

test("legitimate empty responses differ from malformed or missing catalogue data", () => {
  assert.deepEqual(extractCatalogList({ data: { data: { products: [] } } }, 12), { items: [], total: 0, pages: 1 });
  for (const invalid of [undefined, null, {}, { data: {} }, { products: {} }, { products: [null] }, { results: ["invalid"] }]) {
    assert.throws(() => extractCatalogList(invalid, 12), /unexpected response/);
  }
});

test("legacy catalogue envelopes and pagination remain supported", () => {
  assert.deepEqual(extractCatalogList({ data: { items: [product], meta: { count: 13 } } }, 12), { items: [product], total: 13, pages: 2 });
  assert.deepEqual(extractCatalogList({ results: [product], headers: {}, total: 1 }, 12), { items: [product], total: 1, pages: 1 });
});

test("all five public pricing tabs and invalid/missing URL parameters resolve predictably", () => {
  for (const key of Object.keys(PRODUCT_TYPE_MAPPING)) assert.equal(resolvePricingTab(key), key);
  for (const value of [undefined, null, "", "unknown", "__proto__", "constructor"]) {
    assert.equal(resolvePricingTab(value), "academic services");
  }
});

test("pricing initially renders a server-resolved shell and uses one URL-based tab source", () => {
  const page = read("app/pricing/page.tsx");
  const content = read("app/pricing/PricingContent.tsx");
  assert.match(page, /await searchParams/);
  assert.match(page, /resolvePricingTab\(requestedTab\)/);
  assert.doesNotMatch(page, /Loading pricing|use client|useSearchParams/);
  assert.doesNotMatch(content, /useSearchParams|setTab\(/);
  assert.match(content, /new URLSearchParams\(window.location.search\)/);
  assert.match(content, /params.set\("tab", nextTab\)/);
  assert.match(content, /router.replace\(/);
  assert.match(content, /<CatalogPage\s+key=\{tab\}/);
  assert.match(content, /Comprehensive Professional Services/);
});

test("catalogue listing and categories have independent bounded requests, cleanup, and retry", () => {
  const source = read("components/CatalogPage.tsx");
  assert.equal((source.match(/startCatalogRequest\(\(signal\)/g) || []).length, 2);
  assert.equal((source.match(/active = false;\s*request.cancel\(\);/g) || []).length, 2);
  assert.match(source, /if \(active\) setLoading\(false\)/);
  assert.match(source, /if \(active\) setCategoriesLoading\(false\)/);
  assert.match(source, /role="alert"/);
  assert.match(source, /setRequestAttempt\(\(attempt\) => attempt \+ 1\)/);
  assert.match(source, /Retry categories/);
  assert.match(source, /href="\/contact"/);
  assert.match(source, /products.length === 0/);
  assert.match(source, /grid-cols-1 lg:grid-cols-2/);
  assert.match(source, /grid-cols-1 md:grid-cols-2/);
  assert.match(read("lib/apiFetch.ts"), /return apiRequest<T>\(url, "GET", undefined, token, \{\}, signal\)/);
  assert.match(read("lib/apiFetch.ts"), /signal \? \{ signal \}/);
});

test("free consultation has useful loading fallback and resets modal when choosing a different product", () => {
  const page = read("app/free-consultation/page.tsx");
  assert.match(page, /CatalogLoadingState label="Loading available consultations"/);
  assert.match(page, /productType="Marketing, Consultation & Free Services"/);
  assert.match(page, /onBookNow=\{handleBookNow\}/);
  assert.match(page, /key=\{selectedProduct.id\}/);
  assert.match(page, /setSelectedProduct\(null\)/);
  assert.match(page, /productId=\{selectedProduct.id\}/);
  assert.match(read("components/CatalogLoadingState.tsx"), /role="status"/);
  assert.match(read("components/CatalogLoadingState.tsx"), /href="\/contact"/);
  assert.match(read("components/FreeBookingModal.tsx"), /postApiRequest<any>\("\/api\/free-booking", formData\)/);
});
