import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/p/"], disallow: ["/dashboard", "/api"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
