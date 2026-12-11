// Imports the catalogue once per CATALOGUE_VERSION. The applied version is stored in the
// Setting table under "catalogueVersion", so redeploys keep admin edits until the version is bumped.
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import type { PrismaClient } from "../src/generated/prisma/client";
import { CATALOGUE_VERSION } from "./catalogue";
import { importBrandSettings, importCatalogue } from "./catalogue-import";

const VERSION_KEY = "catalogueVersion";

const KIND: Record<string, [string, string]> = {
  ".webp": ["image", "image/webp"],
  ".jpg": ["image", "image/jpeg"],
  ".glb": ["model", "model/gltf-binary"],
};

// Registers catalogue files in the media library so they can be picked in admin.
async function registerMedia(db: PrismaClient, dir = path.resolve("public/catalogue")): Promise<number> {
  let count = 0;
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += await registerMedia(db, full);
      continue;
    }
    const kind = KIND[path.extname(entry.name).toLowerCase()];
    if (!kind) continue;
    const url = "/" + path.relative(path.resolve("public"), full).split(path.sep).join("/");
    const fileName = url.replace(/^\/catalogue\//, "").replace(/\//g, " · ");
    const { size } = await stat(full);
    await db.mediaAsset.upsert({ where: { url }, update: { size }, create: { url, fileName, kind: kind[0], mimeType: kind[1], size } });
    count++;
  }
  return count;
}

export async function syncCatalogue(db: PrismaClient, force = false) {
  const row = await db.setting.findUnique({ where: { key: VERSION_KEY } });
  const applied = typeof row?.value === "number" ? row.value : 0;
  if (!force && applied >= CATALOGUE_VERSION) {
    console.log(`• Catalogue v${applied} already applied — skipped (use --force to re-import)`);
    return false;
  }
  // Old placeholder media rows point at files that no longer exist.
  await db.mediaAsset.deleteMany({ where: { url: { startsWith: "/seed/" } } });
  const { categories, products } = await importCatalogue(db);
  await importBrandSettings(db);
  const media = await registerMedia(db);
  await db.setting.upsert({ where: { key: VERSION_KEY }, update: { value: CATALOGUE_VERSION }, create: { key: VERSION_KEY, value: CATALOGUE_VERSION } });
  console.log(`• Catalogue v${CATALOGUE_VERSION}: ${categories} categories, ${products} products, ${media} media files`);
  return true;
}
