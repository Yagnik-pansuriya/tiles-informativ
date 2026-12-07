import "server-only";
import type { Metadata } from "next";
import type { SiteSettings } from "@/lib/settings-schema";
import { absoluteUrl } from "@/lib/site-url";

type SeoInput = {
  title?: string | null;
  description?: string | null;
  keywords?: string | null;
  image?: string | null;
  path: string;
  canonical?: string | null;
  noIndex?: boolean;
  type?: "website" | "article";
};

const splitKeywords = (k?: string | null) =>
  (k ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

// One place that turns admin-managed SEO fields into Next.js Metadata.
export function buildMetadata(settings: SiteSettings, input: SeoInput): Metadata {
  const { seo, brand } = settings;
  const description = input.description || seo.defaultDescription;
  const image = absoluteUrl(input.image || seo.ogImage);
  const url = absoluteUrl(input.canonical || input.path);
  const noIndex = input.noIndex || !seo.allowIndexing;
  const keywords = [...new Set([...splitKeywords(input.keywords), ...splitKeywords(seo.keywords)])];

  return {
    ...(input.title ? { title: input.title } : {}),
    description,
    keywords,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: input.type ?? "website",
      siteName: brand.siteName,
      title: input.title || seo.defaultTitle,
      description,
      url,
      images: image ? [{ url: image, width: 1200, height: 630 }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title || seo.defaultTitle,
      description,
      images: image ? [image] : undefined,
      ...(seo.twitterHandle ? { site: seo.twitterHandle } : {}),
    },
  };
}
