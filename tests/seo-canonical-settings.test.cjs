const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { registerHooks } = require("node:module");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = file => readFileSync(path.join(root, file), "utf8");
const { SITE_ORIGIN, getSiteVerification, catalogProductUrl, HOME_OPEN_GRAPH } = require("../lib/metadata/site.ts");
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/metadata/site") {
      return nextResolve(pathToFileURL(path.join(root, "lib/metadata/site.ts")).href, context);
    }
    return nextResolve(specifier, context);
  },
});
let sitemap, robots;
try {
  sitemap = require("../app/sitemap.ts").default;
  robots = require("../app/robots.ts").default;
} finally {
  hook.deregister();
}
function filesIn(dir) {
  return readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? filesIn(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
}

test("the homepage canonical is scoped to the homepage and the root has a fixed metadata base", () => {
  assert.equal(SITE_ORIGIN, "https://www.techedusolution.com");
  assert.match(read("app/layout.tsx"), /metadataBase: new URL\(SITE_ORIGIN\)/);
  assert.doesNotMatch(read("app/layout.tsx"), /canonical\s*:/);
  assert.equal(HOME_OPEN_GRAPH.url, undefined);
  assert.match(read("app/page.tsx"), /alternates: \{ canonical: "\/" \}/);
  assert.match(read("app/page.tsx"), /openGraph: \{ \.\.\.HOME_OPEN_GRAPH, url: "\/" \}/);
});

test("verification configuration emits neither blanks nor example codes", () => {
  assert.equal(getSiteVerification({}), undefined);
  assert.equal(getSiteVerification({google:"your-google-site-verification",yandex:" ",yahoo:"your-yahoo-verification-code"}), undefined);
  assert.deepEqual(getSiteVerification({google:"  fixtureGoogleToken  ",yandex:"fixtureYandexToken",yahoo:"<placeholder>"}), {google:"fixtureGoogleToken",yandex:"fixtureYandexToken"});
  assert.deepEqual(getSiteVerification({yahoo:"fixtureYahooToken"}), {yahoo:"fixtureYahooToken"});
});

test("root verification reads the approved environment inputs and leaf metadata has no placeholder overrides", () => {
  const rootMetadata = read("app/layout.tsx");
  for (const key of ["GOOGLE_SITE_VERIFICATION", "YANDEX_SITE_VERIFICATION", "YAHOO_SITE_VERIFICATION"]) {
    assert.match(rootMetadata, new RegExp("process\\.env\\." + key));
  }
  for (const file of filesIn("app").filter(file => /(?:layout|metadata|page)\.tsx?$/.test(file))) {
    const source = read(file);
    assert.doesNotMatch(source, /your-(?:google|yandex|yahoo)-(?:site-)?verification/, file);
    if (file !== "app/layout.tsx") assert.doesNotMatch(source, /verification:\s*\{/, file);
    assert.doesNotMatch(source, /https:\/\/(?:techedusolution\.com|techeduk\.com)(?:[/"])/, file);
  }
});

test("specific public route canonical and social URL match each other", () => {
  const routes = [
    ["app/about/layout.tsx", "/about"],
    ["app/contact/layout.tsx", "/contact"],
    ["app/training/layout.tsx", "/training"],
    ["app/pricing/layout.tsx", "/pricing"],
    ["app/cookie-policy/page.tsx", "/cookie-policy"],
    ["app/terms-conditions/layout.tsx", "/terms-conditions"],
    ["app/career-connect/list-jobs/layout.tsx", "/career-connect/list-jobs"],
    ["app/career-connect/talents/layout.tsx", "/career-connect/talents"],
    ["app/tools/cv-builder/samples/layout.tsx", "/tools/cv-builder/samples"],
    ["app/tools/package-estimator/start/layout.tsx", "/tools/package-estimator/start"],
  ];
  for (const [file, route] of routes) {
    const source = read(file);
    assert.ok(source.includes(`canonical: "${route}"`), file);
    assert.ok(source.includes(`url: "${route}"`), file);
    assert.equal(new URL(route, SITE_ORIGIN).origin, SITE_ORIGIN);
  }
});

test("dynamic listing metadata has its own encoded URL and application pages do not inherit it", () => {
  for (const file of ["app/companies/[id]/layout.tsx","app/career-connect/list-jobs/[id]/layout.tsx"]) {
    const content = read(file);
    assert.match(content, /generateMetadata/);
    assert.match(content, /encodeURIComponent\(id\)/);
    assert.match(content, /alternates: \{ canonical \}/);
    assert.match(content, /openGraph: \{ url: canonical/);
  }
  for (const file of ["app/career-connect/list-jobs/[id]/apply/layout.tsx", "app/career-connect/talents/[slug]/layout.tsx", "app/cv-builder/test/layout.tsx"]) {
    const source = read(file);
    assert.match(source, /canonical: null/);
    assert.match(source, /index: false/);
  }
});

test("permanent host redirect matches only the production apex and uses www with a path wildcard", async () => {
  const config = require("../next.config.js");
  const redirects = await config.redirects();
  const redirect = redirects.find(rule => rule.has?.some(condition => condition.type === "host"));
  assert.equal(redirect.source, "/:path*");
  assert.equal(redirect.destination, SITE_ORIGIN + "/:path*");
  assert.equal(redirect.permanent, true);
  assert.equal(config.trailingSlash, false);
  const matchHost = new RegExp("^" + redirect.has[0].value + "$");
  assert.equal(matchHost.test("techedusolution.com"), true);
  for (const host of ["www.techedusolution.com", "localhost", "deploy-preview.netlify.app", "techedusolution.vercel.app", "techedusolution-example.com"]) {
    assert.equal(matchHost.test(host), false, host);
  }
});

test("robots and sitemap always use the production host even when a preview URL is configured", async () => {
  const previousSite = process.env.NEXT_PUBLIC_SITE_URL;
  const previousApi = process.env.NEXT_PUBLIC_API_URL;
  try {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.test";
    delete process.env.NEXT_PUBLIC_API_URL;
    const value = robots();
    assert.equal(value.sitemap, SITE_ORIGIN + "/sitemap.xml");
    assert.equal(value.host, SITE_ORIGIN);
    const entries = await sitemap();
    assert.equal(entries.length, new Set(entries.map(entry => entry.url)).size);
    for (const entry of entries) {
      assert.equal(new URL(entry.url).origin, SITE_ORIGIN);
      assert.equal(entry.lastModified, undefined);
    }
    for (const route of ["/", "/about", "/contact", "/pricing", "/training", "/cookie-policy", "/copyright-and-licensing", "/terms-conditions"]) {
      assert.ok(entries.some(e => e.url === SITE_ORIGIN + route), route);
    }
    for (const route of ["/privacy-policy", "/cart", "/checkout", "/payment-success", "/dashboard"]) {
      assert.ok(!entries.some(e => e.url === SITE_ORIGIN + route), route);
    }
    assert.match(read("app/privacy-policy/layout.tsx"), /robots: \{ index: false, follow: true \}/);
  } finally {
    if (previousSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = previousSite;
    if (previousApi === undefined) delete process.env.NEXT_PUBLIC_API_URL; else process.env.NEXT_PUBLIC_API_URL = previousApi;
  }
});

test("dynamic sitemap records deduplicate, omit disabled products and use valid source timestamps", async () => {
  const oldFetch = global.fetch;
  const oldApi = process.env.NEXT_PUBLIC_API_URL;
  try {
    process.env.NEXT_PUBLIC_API_URL = "https://example.test";
    global.fetch = async (url) => {
      assert.equal(url, "https://example.test/api/products/public?limit=1000");
      return {ok:true, json:async()=>({data:{products:[
        {slug:"business-analysis",enabled:true,updatedAt:"2026-12-01T00:00:00Z"},
        {slug:"business-analysis",enabled:true},
        {slug:"disabled-product",enabled:false},
        {slug:"other-product",updatedAt:"not-a-date",createdAt:"2026-11-01T00:00:00Z"},
        {slug:"no-date"},
        {slug:""},
        null
      ]}})};
    };
    const entries = await sitemap();
    const products = entries.filter(entry => entry.url.startsWith(SITE_ORIGIN + "/training/catalog/"));
    assert.deepEqual(products.map(entry=>entry.url), ["business-analysis","other-product","no-date"].map(catalogProductUrl));
    assert.equal(products[0].lastModified.toISOString(), "2026-12-01T00:00:00.000Z");
    assert.equal(products[1].lastModified.toISOString(), "2026-11-01T00:00:00.000Z");
    assert.equal(products[2].lastModified, undefined);
    global.fetch = async () => { throw Error("Fixture network unavailable"); };
    assert.ok((await sitemap()).some(entry => entry.url === SITE_ORIGIN + "/contact"));
  } finally {
    global.fetch = oldFetch;
    if (oldApi === undefined) delete process.env.NEXT_PUBLIC_API_URL; else process.env.NEXT_PUBLIC_API_URL = oldApi;
  }
});

test("catalogue metadata, structured data and sitemap share the same product URL builder", () => {
  assert.equal(catalogProductUrl("business-analysis"), SITE_ORIGIN + "/training/catalog/business-analysis");
  assert.equal(catalogProductUrl("café-training"), SITE_ORIGIN + "/training/catalog/caf%C3%A9-training");
  for (const invalid of [null, "", " ", "a/b", ".", "..", "a?b"]) assert.equal(catalogProductUrl(invalid), undefined);
  const page = read("app/training/catalog/[slug]/page.tsx");
  assert.match(page, /const canonicalUrl = catalogProductUrl\(product.slug\) \?\? url/);
  assert.match(page, /const url = catalogProductUrl\(product.slug\)/);
  assert.match(read("app/sitemap.ts"), /catalogProductUrl\(product.slug\)/);
  const pricing = read("lib/metadata/pricing.ts");
  assert.match(pricing, /url: catalogProductUrl\(product.slug\)/);
  assert.doesNotMatch(pricing, /canonical:.*\?category/);
});
