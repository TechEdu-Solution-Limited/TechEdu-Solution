import type { MetadataRoute } from "next";

import { SITE_ORIGIN as BASE_URL } from "@/lib/metadata/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/dashboard/",
          "/cart",
          "/checkout",
          "/payment-success",
          "/payment-failed",
          "/jobs-management",
          "/jobs-management/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}


