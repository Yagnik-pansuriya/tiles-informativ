// Builds all catalogue imagery into public/catalogue/ from:
//   • the product photo folder (transparent PNG cut-outs)  → studio covers
//   • the brochure, rendered to PNG pages at 300 dpi        → product photos, drawings, brand photos
//
// 1) Render the brochure pages once (needs Python + PyMuPDF):
//      python scripts/catalogue/render-brochure.py "Selloza Brochure.pdf" <pages-dir>
// 2) npm run catalogue:images -- --photos selloza/selloza --pages <pages-dir>
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { catalogueCategories, catalogueProducts, type Box, type CatalogueProduct } from "../../prisma/catalogue";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return path.resolve(i > 0 ? process.argv[i + 1] : fallback);
};
const PHOTOS = arg("photos", "selloza/selloza");
const PAGES = arg("pages", "brochure-pages");
const OUT = path.resolve("public/catalogue");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;

const PAGE_W = 935;
const PAGE_H = 1322;
const WEBP = { quality: 84, effort: 5 } as const;

const pageFile = (n: number) => path.join(PAGES, `p${String(n).padStart(2, "0")}.png`);

async function crop(page: number, [x0, y0, x1, y1]: Box) {
  const file = pageFile(page);
  const meta = await sharp(file).metadata();
  const sx = meta.width! / PAGE_W;
  const sy = meta.height! / PAGE_H;
  const left = Math.max(0, Math.round(x0 * sx));
  const top = Math.max(0, Math.round(y0 * sy));
  return sharp(file)
    .extract({ left, top, width: Math.min(meta.width! - left, Math.round((x1 - x0) * sx)), height: Math.min(meta.height! - top, Math.round((y1 - y0) * sy)) })
    .png()
    .toBuffer();
}

// Soft studio backdrop with a floor glow, as SVG → raster.
function backdrop(w: number, h: number, tone: "light" | "dark") {
  const [top, bottom, glow] = tone === "light" ? ["#f6f4f0", "#dedad3", "rgba(255,255,255,0.9)"] : ["#2a2c31", "#121316", "rgba(255,214,90,0.10)"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <radialGradient id="r" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#r)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function shadowSvg(w: number, h: number, cx: number, cy: number, rx: number, ry: number, opacity: number) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(ry * 0.9)}"/></filter></defs>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="rgba(0,0,0,${opacity})" filter="url(#b)"/>
  </svg>`);
}

// Places a transparent cut-out on a backdrop, standing on an implied floor with a contact shadow.
async function studio(cutout: Buffer, w: number, h: number, tone: "light" | "dark", fill = 0.78) {
  const trimmed = await sharp(cutout).trim().png().toBuffer();
  const m = await sharp(trimmed).metadata();
  const scale = Math.min((w * fill) / m.width!, (h * fill) / m.height!);
  const pw = Math.round(m.width! * scale);
  const ph = Math.round(m.height! * scale);
  const left = Math.round((w - pw) / 2);
  const top = Math.round(h * 0.88 - ph);
  const product = await sharp(trimmed).resize(pw, ph).png().toBuffer();
  return sharp(await backdrop(w, h, tone))
    .composite([
      { input: shadowSvg(w, h, w / 2, top + ph - 4, pw * 0.42, Math.max(10, ph * 0.035), tone === "light" ? 0.28 : 0.6), left: 0, top: 0 },
      { input: product, left, top },
    ])
    .webp(WEBP)
    .toBuffer();
}

// Fits an image inside w×h on a solid background (for drawings and white-background photos).
async function contain(input: Buffer, w: number, h: number, bg: string, pad = 0.08, trimWhite = false) {
  let img = input;
  if (trimWhite) img = await sharp(img).trim({ background: "#ffffff", threshold: 18 }).png().toBuffer();
  const inner = await sharp(img)
    .resize(Math.round(w * (1 - pad * 2)), Math.round(h * (1 - pad * 2)), { fit: "inside" })
    .png()
    .toBuffer();
  return sharp({ create: { width: w, height: h, channels: 3, background: bg } })
    .composite([{ input: inner, gravity: "centre" }])
    .webp(WEBP)
    .toBuffer();
}

const cover = (input: Buffer, w: number, h: number) => sharp(input).resize(w, h, { fit: "cover", position: "centre" }).webp(WEBP).toBuffer();

async function save(rel: string, buf: Buffer) {
  const file = path.join(OUT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buf);
  return "/catalogue/" + rel;
}

/** Returns the gallery (public URLs) written for a product. Index 0 = wide 16:10, 1 = cover 4:5, then 4:3 shots. */
export async function buildProduct(p: CatalogueProduct) {
  const { images: src } = p;
  const dir = `products/${p.slug}`;
  const out: { cover?: string; wide?: string; photo?: string; drawing?: string } = {};

  const cut = src.cutout ? path.join(PHOTOS, src.cutout) : null;
  if (cut && !existsSync(cut)) throw new Error(`Missing photo ${cut}`);
  const photo = src.page && src.photo ? await crop(src.page, src.photo) : null;

  if (cut) {
    const png = await sharp(cut).png().toBuffer();
    out.cover = await save(`${dir}/cover.webp`, await studio(png, 1600, 2000, "light"));
    out.wide = await save(`${dir}/wide.webp`, await studio(png, 1920, 1200, "dark", 0.74));
    if (photo) out.photo = await save(`${dir}/photo.webp`, src.photoOnWhite ? await contain(photo, 1600, 1200, "#ffffff", 0.06, true) : await cover(photo, 1600, 1200));
  } else if (photo) {
    if (src.photoOnWhite) {
      out.cover = await save(`${dir}/cover.webp`, await contain(photo, 1600, 2000, "#ffffff", 0.08, true));
      out.wide = await save(`${dir}/wide.webp`, await contain(photo, 1920, 1200, "#ffffff", 0.06, true));
    } else {
      out.cover = await save(`${dir}/cover.webp`, await cover(photo, 1600, 2000));
      out.wide = await save(`${dir}/wide.webp`, await cover(photo, 1920, 1200));
    }
  } else {
    throw new Error(`No image source for ${p.slug}`);
  }
  if (src.page && src.drawing) {
    out.drawing = await save(`${dir}/drawing.webp`, await contain(await crop(src.page, src.drawing), 1600, 1200, "#ffffff", 0.06, true));
  }
  return out;
}

const BRAND: { name: string; page: number; box: Box; w: number; h: number }[] = [
  { name: "factory-aerial", page: 2, box: [45, 43, 460, 428], w: 1400, h: 1300 },
  { name: "glazing", page: 2, box: [475, 43, 890, 428], w: 1400, h: 1300 },
  { name: "factory-front", page: 2, box: [45, 440, 890, 884], w: 2400, h: 1260 },
  { name: "ball-mill", page: 2, box: [45, 895, 460, 1280], w: 1400, h: 1300 },
  { name: "kiln", page: 2, box: [475, 895, 890, 1280], w: 1400, h: 1300 },
  { name: "cover", page: 1, box: [0, 0, 935, 1322], w: 1500, h: 2120 },
  { name: "lifestyle-room", page: 8, box: [0, 0, 935, 1322], w: 1500, h: 2120 },
  { name: "lifestyle-arch", page: 9, box: [0, 0, 935, 1322], w: 1500, h: 2120 },
  { name: "wc-features", page: 7, box: [0, 0, 935, 1322], w: 1500, h: 2120 },
  { name: "world-map", page: 3, box: [0, 360, 935, 975], w: 2000, h: 1316 },
  { name: "certificates", page: 3, box: [66, 1010, 435, 1242], w: 1400, h: 880 },
  { name: "hygiene-features", page: 6, box: [70, 110, 935, 1240], w: 1500, h: 1960 },
];

async function buildBrand() {
  for (const b of BRAND) {
    const buf = await crop(b.page, b.box);
    await save(`brand/${b.name}.webp`, await sharp(buf).resize(b.w, b.h, { fit: "cover" }).webp(WEBP).toBuffer());
  }
  // Hero 1: the dark lifestyle scene (page 8) cropped to the products.
  const room = await crop(8, [0, 430, 935, 1000]);
  await save("brand/hero-1.webp", await sharp(room).resize(2400, 1460, { fit: "cover" }).webp(WEBP).toBuffer());
  // OG image
  const og = await sharp(room).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 84 }).toBuffer();
  await mkdir(path.join(OUT, "brand"), { recursive: true });
  await writeFile(path.join(OUT, "brand/og.jpg"), og);
  // Hero 2: the colour collection side by side on white.
  const colour = await Promise.all(
    catalogueProducts.filter((p) => ["onix", "opal", "opera"].includes(p.slug)).map(async (p) =>
      sharp(await crop(p.images.page!, p.images.photo!)).trim({ background: "#ffffff", threshold: 18 }).resize(620, 880, { fit: "inside" }).png().toBuffer(),
    ),
  );
  const W = 2400, H = 1460;
  const comps = await Promise.all(
    colour.map(async (buf, i) => {
      const m = await sharp(buf).metadata();
      return { input: buf, left: Math.round(W * (0.22 + i * 0.28) - m.width! / 2), top: Math.round(H * 0.82 - m.height!) };
    }),
  );
  await save("brand/hero-2.webp", await sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } }).composite(comps).webp(WEBP).toBuffer());
}

await mkdir(OUT, { recursive: true });
if (!ONLY || ONLY.includes("brand")) {
  await buildBrand();
  console.log("✓ brand images");
}
for (const p of catalogueProducts) {
  if (ONLY && !ONLY.includes(p.slug)) continue;
  const r = await buildProduct(p);
  console.log("✓", p.slug, Object.keys(r).join(", "));
}
// Category images reuse a representative product cover.
for (const c of catalogueCategories) {
  const coverFile = path.join(OUT, "products", c.coverFrom, "cover.webp");
  if (existsSync(coverFile)) await save(`categories/${c.slug}.webp`, await sharp(coverFile).resize(1200, 1500, { fit: "cover" }).webp(WEBP).toBuffer());
}
console.log("✓ category images");
