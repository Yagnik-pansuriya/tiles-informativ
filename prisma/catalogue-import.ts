// Writes the Selloza catalogue (prisma/catalogue.ts) into the database.
// Used by prisma/seed.ts and scripts/catalogue/sync.ts.
import type { PrismaClient } from "../src/generated/prisma/client";
import { parseSettingsGroup, type SettingsKey } from "../src/lib/settings-schema";
import {
  brandContent,
  catalogueCategories,
  catalogueHeroSlides,
  catalogueProducts,
  describe,
  FEATURES,
  finishes,
  shortDescription,
  specs,
  type CatalogueProduct,
} from "./catalogue";

const img = (slug: string, name: string) => `/catalogue/products/${slug}/${name}.webp`;

// Which images exist per product follows the rules in scripts/catalogue/build-images.mts.
export function productGallery(p: CatalogueProduct) {
  const g = [img(p.slug, "wide"), img(p.slug, "cover")];
  if (p.images.cutout && p.images.page && p.images.photo) g.push(img(p.slug, "photo"));
  if (p.images.page && p.images.drawing) g.push(img(p.slug, "drawing"));
  return g;
}

/** Deletes every product and category, then loads the catalogue. */
export async function importCatalogue(db: PrismaClient) {
  await db.product.deleteMany();
  await db.category.deleteMany();

  const categoryIds = new Map<string, string>();
  for (const [order, c] of catalogueCategories.entries()) {
    const row = await db.category.create({
      data: {
        slug: c.slug,
        name: c.name,
        description: c.description,
        image: `/catalogue/categories/${c.slug}.webp`,
        order,
        seoTitle: `${c.name} — Selloza Sanitaryware`,
        seoDescription: c.description,
        seoKeywords: c.seoKeywords,
      },
    });
    categoryIds.set(c.slug, row.id);
  }

  for (const [order, p] of catalogueProducts.entries()) {
    const gallery = productGallery(p);
    const featureRows = p.features.map((f) => ({ ...FEATURES[f] }));
    const title = p.type ? `${p.name} (${p.type})` : p.name;
    await db.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        code: null,
        tagline: p.tagline,
        shortDescription: shortDescription(p),
        description: describe(p),
        categoryId: categoryIds.get(p.category) ?? null,
        coverImage: img(p.slug, "cover"),
        gallery,
        modelUrl: `/catalogue/models/${p.slug}.glb`,
        modelScale: 1,
        features: featureRows,
        specs: specs(p),
        finishes: finishes(p),
        highlights: featureRows.slice(0, 4).map((f, i) => ({ title: f.title, body: f.description, image: gallery[i % gallery.length] })),
        isFeatured: !!p.isFeatured,
        isPublished: true,
        order,
        seoTitle: `${title} — ${catalogueCategories.find((c) => c.slug === p.category)!.name}`,
        seoDescription: `${p.tagline} ${shortDescription(p)}.`,
        seoKeywords: `${p.name}, Selloza ${p.name}, ${catalogueCategories.find((c) => c.slug === p.category)!.seoKeywords}`,
        ogImage: img(p.slug, "wide"),
      },
    });
  }

  await db.heroSlide.deleteMany();
  for (const [order, s] of catalogueHeroSlides.entries()) await db.heroSlide.create({ data: { ...s, order } });

  return { categories: catalogueCategories.length, products: catalogueProducts.length };
}

/** Merges the brochure's brand / about / home / contact / SEO content into the stored settings. */
export async function importBrandSettings(db: PrismaClient) {
  const merge = async (key: SettingsKey, patch: Record<string, unknown>) => {
    const row = await db.setting.findUnique({ where: { key } });
    const value = parseSettingsGroup(key, { ...((row?.value as object) ?? {}), ...patch });
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  };
  await merge("brand", { siteName: brandContent.siteName, tagline: brandContent.tagline, footerText: brandContent.footerText });
  await merge("contact", brandContent.contact);
  await merge("about", brandContent.about);
  await merge("home", brandContent.home);
  await merge("seo", brandContent.seo);

  const pages = [
    { path: "/products", title: "All Products", description: "One piece closets, wall hung closets, table top, wall hung and pedestal basins, urinals, pans and accessories from Selloza Sanitaryware." },
    { path: "/collections", title: "Product Range", description: "Browse the Selloza Sanitaryware range by category." },
    { path: "/about", title: "About Selloza Sanitaryware", description: brandContent.about.intro },
    { path: "/contact", title: "Contact Selloza Sanitaryware", description: "Selloza Sanitaryware LLP, Halavad Highway, Morbi, Gujarat, India." },
  ];
  for (const p of pages) await db.pageSeo.upsert({ where: { path: p.path }, update: { title: p.title, description: p.description }, create: p });
}
