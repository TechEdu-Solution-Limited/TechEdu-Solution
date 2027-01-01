import type { Metadata } from "next";

/** The production origin is fixed; preview hosts and arbitrary environment URLs must not become canonical. */
export const SITE_ORIGIN = "https://www.techedusolution.com";

export const HOME_OPEN_GRAPH = {
  title: "TechEdu Solution Limited - Empowering Education & Career Growth",
  description:
    "Transform your academic and professional journey with TechEdu Solution Limited. Access personalized mentorship, scholarship guidance, CV building tools, and data-driven career development solutions.",
  type: "website",
  locale: "en_US",
  siteName: "TechEdu Solution Limited",
  images: [
    { url: "/og-image.jpg", width: 1200, height: 630, alt: "TechEdu Solution Limited" },
  ],
} satisfies NonNullable<Metadata["openGraph"]>;

type VerificationCodes = { google?: string; yandex?: string; yahoo?: string };

/** Do not emit empty or example verification tags. Real tokens are supplied at deployment time. */
export function getSiteVerification(codes: VerificationCodes): VerificationCodes | undefined {
  const verified: VerificationCodes = {};
  for (const provider of ["google", "yandex", "yahoo"] as const) {
    const token = codes[provider]?.trim();
    if (token && !/^(your[-_ ]|replace[-_ ]?me|placeholder|example[-_ ])/i.test(token) &&
        !/[<>\s]/.test(token)) {
      verified[provider] = token;
    }
  }
  return Object.keys(verified).length ? verified : undefined;
}

/** Dynamic public URLs have exactly one encoded route segment. */
export function catalogProductUrl(slug: unknown): string | undefined {
  if (typeof slug !== "string" || !slug.trim() || slug !== slug.trim() ||
      slug === "." || slug === ".." || /[/\\?#\x00-\x1f\x7f]/.test(slug)) return undefined;
  try {
    return `${SITE_ORIGIN}/training/catalog/${encodeURIComponent(slug)}`;
  } catch {
    return undefined;
  }
}
