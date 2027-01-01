import type { MetadataRoute } from "next";

import { SITE_ORIGIN as BASE_URL, catalogProductUrl } from "@/lib/metadata/site";

type PublicProduct = {
  slug: string;
  updatedAt?: string;
  createdAt?: string;
  enabled?: boolean;
};

async function fetchPublicProducts(): Promise<PublicProduct[]> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL;
  if (!apiBase) return [];

  try {
    const res = await fetch(
      `${apiBase}/api/products/public?limit=1000`,
      {
        // Cache but allow periodic refresh
        next: { revalidate: 60 * 60 }, // 1 hour
      }
    );

    if (!res.ok) return [];

    const json = await res.json();
    // Support multiple possible shapes
    const payload = json?.data ?? json ?? {};
    const products: PublicProduct[] =
      payload.products ?? payload.items ?? payload.results ?? [];

    if (!Array.isArray(products)) return [];

    return products.filter((p) => p && typeof p === "object" && (!("enabled" in p) || p.enabled === true));
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/` },
    { url: `${BASE_URL}/about` },
    { url: `${BASE_URL}/academic-services` },
    { url: `${BASE_URL}/career-development` },
    { url: `${BASE_URL}/training` },
    { url: `${BASE_URL}/pricing` },
    { url: `${BASE_URL}/career-connect` },
    { url: `${BASE_URL}/career-connect/graduates` },
    { url: `${BASE_URL}/career-connect/employers` },
    { url: `${BASE_URL}/career-connect/list-jobs` },
    { url: `${BASE_URL}/career-connect/talents` },
    { url: `${BASE_URL}/free-consultation` },
    { url: `${BASE_URL}/corporate-consultancy` },
    { url: `${BASE_URL}/contact` },
    { url: `${BASE_URL}/tools/cv-builder` },
    { url: `${BASE_URL}/tools/cv-builder/samples` },
    { url: `${BASE_URL}/tools/scholarship-coach` },
    { url: `${BASE_URL}/tools/package-estimator` },
    { url: `${BASE_URL}/tools/resources` },
    { url: `${BASE_URL}/training/catalog` },
    { url: `${BASE_URL}/training/individual` },
    { url: `${BASE_URL}/training/teams` },
    { url: `${BASE_URL}/training/certifications` },
    { url: `${BASE_URL}/companies` },
    // Re-add /privacy-policy when the final approved notice replaces the holding page.
    { url: `${BASE_URL}/copyright-and-licensing` },
    { url: `${BASE_URL}/cookie-policy` },
    { url: `${BASE_URL}/terms-conditions` },
  ];

  const productRoutes: MetadataRoute.Sitemap = [];

  const products = await fetchPublicProducts();
  const seen = new Set<string>();
  for (const product of products) {
    const url = catalogProductUrl(product.slug);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const date = [product.updatedAt, product.createdAt]
      .map((value) => (typeof value === "string" ? new Date(value) : undefined))
      .find((value) => value && Number.isFinite(value.getTime()));
    productRoutes.push({ url, ...(date ? { lastModified: date } : {}) });
  }

  return [...staticRoutes, ...productRoutes];
}


