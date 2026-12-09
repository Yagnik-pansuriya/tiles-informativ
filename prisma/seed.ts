// Seeds mock data. Safe to run repeatedly (upserts by slug).
//   npm run db:seed            → add/update mock catalogue, create first admin if none exists
//   npm run db:seed -- --reset → wipe catalogue + hero slides first, then seed
import "dotenv/config";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { parseSettingsGroup, SETTINGS_KEYS } from "../src/lib/settings-schema";
import { seedCategories, seedHeroSlides, seedProducts } from "./seed-data";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./data/app.db" }),
});

const STATIC_PAGES = [
  { path: "/", title: null, description: null },
  { path: "/products", title: "All Products", description: "Browse the complete range of basins, water closets, faucets, showers, bathtubs and tiles." },
  { path: "/collections", title: "Collections", description: "Explore our sanitaryware and surface collections." },
  { path: "/about", title: "About Us", description: "Our story, our craft and the values behind every product." },
  { path: "/contact", title: "Contact & Showroom", description: "Visit the experience centre or get in touch with our team." },
];

const KIND: Record<string, [string, string]> = {
  ".webp": ["image", "image/webp"],
  ".jpg": ["image", "image/jpeg"],
  ".png": ["image", "image/png"],
  ".mp4": ["video", "video/mp4"],
  ".glb": ["model", "model/gltf-binary"],
};

// Registers the generated placeholder files in the media library so they can be picked in admin.
async function registerSeedMedia(dir = path.resolve("public/seed")): Promise<number> {
  let count = 0;
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += await registerSeedMedia(full);
      continue;
    }
    const kind = KIND[path.extname(entry.name).toLowerCase()];
    if (!kind) continue;
    const url = "/" + path.relative(path.resolve("public"), full).split(path.sep).join("/");
    const fileName = url.replace(/^\/seed\//, "").replace(/\//g, " · ");
    const { size } = await stat(full);
    await db.mediaAsset.upsert({ where: { url }, update: {}, create: { url, fileName, kind: kind[0], mimeType: kind[1], size } });
    count++;
  }
  return count;
}

async function main() {
  const reset = process.argv.includes("--reset");
  if (reset) {
    await db.product.deleteMany();
    await db.category.deleteMany();
    await db.heroSlide.deleteMany();
    console.log("• Cleared products, categories and hero slides");
  }

  // First admin
  if ((await db.adminUser.count()) === 0) {
    const email = (process.env.SEED_ADMIN_EMAIL || "admin@sellozasanitaryware.com").toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";
    await db.adminUser.create({
      data: {
        email,
        name: process.env.SEED_ADMIN_NAME || "Site Admin",
        role: "SUPER_ADMIN",
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    console.log(`• Created super admin ${email}`);
  }

  // Settings: write defaults only for groups that don't exist yet (never overwrite admin edits)
  for (const key of SETTINGS_KEYS) {
    const exists = await db.setting.findUnique({ where: { key } });
    if (!exists) await db.setting.create({ data: { key, value: parseSettingsGroup(key, {}) } });
  }
  console.log("• Settings defaults ensured");

  for (const page of STATIC_PAGES) {
    await db.pageSeo.upsert({ where: { path: page.path }, update: {}, create: page });
  }

  const categoryIds = new Map<string, string>();
  for (const [order, c] of seedCategories.entries()) {
    const data = {
      name: c.name,
      description: c.description,
      image: `/seed/categories/${c.slug}.webp`,
      order,
      seoTitle: `${c.name} — Designs & Specifications`,
      seoDescription: c.description,
      seoKeywords: c.seoKeywords,
    };
    const row = await db.category.upsert({ where: { slug: c.slug }, update: data, create: { slug: c.slug, ...data } });
    categoryIds.set(c.slug, row.id);
  }
  console.log(`• ${seedCategories.length} categories`);

  for (const [order, p] of seedProducts.entries()) {
    const img = (n: string) => `/seed/products/${p.slug}/${n}.webp`;
    const gallery = [img("cover"), img("gallery-1"), img("gallery-2"), img("gallery-3")];
    const data = {
      name: p.name,
      code: p.code,
      tagline: p.tagline,
      shortDescription: p.shortDescription,
      description: p.description,
      categoryId: categoryIds.get(p.category) ?? null,
      coverImage: img("cover"),
      gallery,
      modelUrl: `/seed/models/${p.slug}.glb`,
      modelScale: p.modelScale ?? 1,
      features: p.features,
      specs: p.specs,
      finishes: p.finishes,
      highlights: p.highlights.map((h, i) => ({ ...h, image: gallery[(i % 3) + 1] })),
      isFeatured: p.isFeatured,
      isPublished: true,
      order,
      seoTitle: `${p.name} (${p.code})`,
      seoDescription: p.shortDescription,
      seoKeywords: p.seoKeywords,
      ogImage: img("gallery-1"),
    };
    await db.product.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
  }
  console.log(`• ${seedProducts.length} products`);

  console.log(`• ${await registerSeedMedia()} placeholder media files in library`);

  if ((await db.heroSlide.count()) === 0) {
    for (const [order, s] of seedHeroSlides.entries()) {
      await db.heroSlide.create({ data: { ...s, order } });
    }
    console.log(`• ${seedHeroSlides.length} hero slides`);
  }
}

main()
  .then(() => console.log("✓ Seed complete"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
