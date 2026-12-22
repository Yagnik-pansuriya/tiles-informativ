// Public, cached reads. Admin mutations invalidate these with updateTag(TAGS.x).
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { TAGS } from "@/lib/cache-tags";
import { asArray, asStringArray, pickFeature, pickFinish, pickHighlight, pickSpec } from "@/lib/json";
import { parseSettingsGroup, SETTINGS_KEYS, type SiteSettings } from "@/lib/settings-schema";
import type { PublicCategory, PublicHeroSlide, PublicProduct } from "@/lib/types";
import type { Prisma } from "@/generated/prisma/client";

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);

  const rows = await db.setting.findMany();
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(
    SETTINGS_KEYS.map((key) => [key, parseSettingsGroup(key, byKey.get(key))]),
  ) as SiteSettings;
}

export async function getHeroSlides(): Promise<PublicHeroSlide[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.hero);

  const slides = await db.heroSlide.findMany({ where: { isActive: true }, orderBy: { order: "asc" } });
  return slides.map((s) => ({
    id: s.id,
    eyebrow: s.eyebrow,
    title: s.title,
    subtitle: s.subtitle,
    mediaType: (["IMAGE", "VIDEO", "MODEL"].includes(s.mediaType) ? s.mediaType : "IMAGE") as PublicHeroSlide["mediaType"],
    mediaUrl: s.mediaUrl,
    posterUrl: s.posterUrl,
    ctaLabel: s.ctaLabel,
    ctaHref: s.ctaHref,
    overlayOpacity: s.overlayOpacity,
    align: s.align === "center" ? "center" : "left",
  }));
}

export async function getCategories(): Promise<PublicCategory[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.categories, TAGS.products);

  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: { _count: { select: { products: { where: { isPublished: true } } } } },
  });
  return categories.map(({ _count, createdAt: _c, updatedAt: _u, isActive: _a, order: _o, ...c }) => ({
    ...c,
    productCount: _count.products,
  }));
}

export async function getCategoryBySlug(slug: string): Promise<PublicCategory | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.categories, TAGS.products);

  const categories = await getCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

const productInclude = { category: { select: { name: true, slug: true, isActive: true } } } as const;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toPublicProduct(p: ProductRow): PublicProduct {
  const gallery = asStringArray(p.gallery);
  // Some older records point at another model's bundled cover. Use the
  // product's own gallery image in that case, preserving custom uploads.
  const ownCover = `/catalogue/products/${p.slug}/cover.webp`;
  const staleCover =
    p.coverImage && /^\/catalogue\/products\/[^/]+\/cover\.webp$/.test(p.coverImage) && !gallery.includes(p.coverImage);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    code: p.code,
    tagline: p.tagline,
    shortDescription: p.shortDescription,
    description: p.description,
    category: p.category?.isActive ? { name: p.category.name, slug: p.category.slug } : null,
    coverImage: staleCover && gallery.includes(ownCover) ? ownCover : p.coverImage,
    gallery,
    modelUrl: p.category?.slug === "accessories" ? null : p.modelUrl,
    modelScale: p.modelScale,
    features: asArray(p.features, pickFeature),
    specs: asArray(p.specs, pickSpec),
    finishes: asArray(p.finishes, pickFinish),
    highlights: asArray(p.highlights, pickHighlight),
    isFeatured: p.isFeatured,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    seoKeywords: p.seoKeywords,
    ogImage: p.ogImage,
    canonicalUrl: p.canonicalUrl,
    noIndex: p.noIndex,
    updatedAt: p.updatedAt,
  };
}

export async function getProducts(categorySlug?: string): Promise<PublicProduct[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);

  const products = await db.product.findMany({
    where: {
      isPublished: true,
      ...(categorySlug ? { category: { slug: categorySlug, isActive: true } } : {}),
    },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: productInclude,
  });
  return products.map(toPublicProduct);
}

export async function getFeaturedProducts(): Promise<PublicProduct[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);

  const all = await getProducts();
  const featured = all.filter((p) => p.isFeatured);
  return (featured.length ? featured : all).slice(0, 6);
}

export async function getProductBySlug(slug: string): Promise<PublicProduct | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);

  const product = await db.product.findFirst({ where: { slug, isPublished: true }, include: productInclude });
  return product ? toPublicProduct(product) : null;
}

export async function getRelatedProducts(product: PublicProduct): Promise<PublicProduct[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.products);

  const all = await getProducts();
  const sameCategory = all.filter((p) => p.id !== product.id && p.category?.slug === product.category?.slug);
  const others = all.filter((p) => p.id !== product.id && p.category?.slug !== product.category?.slug);
  return [...sameCategory, ...others].slice(0, 4);
}

export type PageSeoData = {
  title: string | null;
  description: string | null;
  keywords: string | null;
  ogImage: string | null;
  noIndex: boolean;
};

export async function getPageSeo(path: string): Promise<PageSeoData | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.seo);

  const row = await db.pageSeo.findUnique({ where: { path } });
  return row
    ? { title: row.title, description: row.description, keywords: row.keywords, ogImage: row.ogImage, noIndex: row.noIndex }
    : null;
}

export type PublicCatalogue = {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImage: string | null;
  pageCount: number;
  sizeMb: number;
  updatedAt: string;
};

// Active catalogues that have something to download.
export async function getCatalogues(): Promise<PublicCatalogue[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.catalogues);

  const rows = await db.catalogue.findMany({ where: { isActive: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
  return rows
    .filter((c) => c.sourcePdf || c.productMode !== "SELECTED" || (Array.isArray(c.extraProducts) && c.extraProducts.length > 0))
    .map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      description: c.description,
      coverImage: c.coverImage,
      pageCount: c.pageCount,
      sizeMb: Math.round((c.sourceSize / 1024 / 1024) * 10) / 10,
      updatedAt: c.updatedAt.toISOString(),
    }));
}
