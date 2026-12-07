import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await getSettings();
  return {
    rules: seo.allowIndexing
      ? { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
