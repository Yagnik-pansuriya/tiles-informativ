import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import sharp from "sharp";
import { db } from "@/lib/db";
import { asArray, asStringArray, pickSpec } from "@/lib/json";
import { resolveMediaPath, UPLOAD_DIR } from "@/lib/storage";
import { parseSettingsGroup, type SiteSettings } from "@/lib/settings-schema";
import { hotspotUrl } from "./links";

// Uploaded source PDFs and generated (per domain) PDFs live outside git, next to other uploads.
export const CATALOGUE_DIR = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, "catalogues");
const SOURCE_DIR = path.join(/*turbopackIgnore: true*/ CATALOGUE_DIR, "source");
const CACHE_DIR = path.join(/*turbopackIgnore: true*/ CATALOGUE_DIR, "generated");

export function sourcePath(rel: string) {
  const target = path.resolve(/*turbopackIgnore: true*/ CATALOGUE_DIR, rel);
  return target.startsWith(CATALOGUE_DIR + path.sep) ? target : null;
}

export async function saveSourcePdf(catalogueId: string, bytes: Buffer) {
  await mkdir(SOURCE_DIR, { recursive: true });
  const name = `${catalogueId}-${Date.now().toString(36)}.pdf`;
  await writeFile(path.join(/*turbopackIgnore: true*/ SOURCE_DIR, name), bytes);
  return `source/${name}`;
}

export async function removeFile(rel: string | null | undefined) {
  const file = rel ? sourcePath(rel) : null;
  if (file) await rm(file, { force: true });
}

// Drops every generated copy of a catalogue (after it is deleted).
export async function clearGenerated(catalogueId: string) {
  await rm(path.join(/*turbopackIgnore: true*/ CACHE_DIR, catalogueId), { recursive: true, force: true });
}

const loadCatalogue = (id: string) =>
  db.catalogue.findUnique({
    where: { id },
    include: {
      hotspots: {
        where: { isActive: true },
        orderBy: [{ page: "asc" }, { y: "asc" }, { x: "asc" }],
        include: { product: { select: { slug: true, name: true, code: true, updatedAt: true } } },
      },
    },
  });
type LoadedCatalogue = NonNullable<Awaited<ReturnType<typeof loadCatalogue>>>;

export type ProductMode = "ACTIVE" | "ALL" | "SELECTED";

const productSelect = {
  id: true,
  slug: true,
  name: true,
  code: true,
  tagline: true,
  coverImage: true,
  specs: true,
  isPublished: true,
  updatedAt: true,
  category: { select: { name: true, updatedAt: true } },
} as const;

// Products that get generated pages, in catalogue order.
export async function loadCatalogueProducts(c: { productMode: string; extraProducts: unknown }) {
  if (c.productMode === "ACTIVE" || c.productMode === "ALL") {
    return db.product.findMany({
      where: c.productMode === "ACTIVE" ? { isPublished: true } : {},
      orderBy: [{ category: { order: "asc" } }, { order: "asc" }, { name: "asc" }],
      select: productSelect,
    });
  }
  const ids = asStringArray(c.extraProducts);
  if (!ids.length) return [];
  const rows = await db.product.findMany({ where: { id: { in: ids } }, select: productSelect });
  // Keep the admin's order.
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r) => !!r);
}
type CatalogueProduct = Awaited<ReturnType<typeof loadCatalogueProducts>>[number];

type BuildContext = { baseUrl: string; domain: string; brand: SiteSettings["brand"]; contact: SiteSettings["contact"] };

// Returns the generated PDF for this domain, building it once and reusing it until anything changes:
// the catalogue (version), its hotspots, its products, or the brand/contact details printed in it.
export async function getCataloguePdf(catalogueId: string, domain: string, baseUrl: string) {
  const catalogue = await loadCatalogue(catalogueId);
  if (!catalogue) return null;
  const [products, rows] = await Promise.all([
    loadCatalogueProducts(catalogue),
    db.setting.findMany({ where: { key: { in: ["brand", "contact"] } } }),
  ]);
  const setting = (key: string) => rows.find((r) => r.key === key)?.value;
  const ctx: BuildContext = { baseUrl, domain, brand: parseSettingsGroup("brand", setting("brand")), contact: parseSettingsGroup("contact", setting("contact")) };

  const stamp = createHash("sha1")
    .update(
      JSON.stringify([
        BUILD_VERSION,
        catalogue.version,
        catalogue.updatedAt.getTime(),
        catalogue.hotspots.map((h) => [h.id, h.updatedAt.getTime(), h.product?.updatedAt.getTime()]),
        products.map((p) => [p.id, p.updatedAt.getTime(), p.category?.updatedAt.getTime()]),
        ctx,
      ]),
    )
    .digest("hex")
    .slice(0, 16);
  const dir = path.join(/*turbopackIgnore: true*/ CACHE_DIR, catalogue.id);
  const prefix = `${domain.replace(/[^a-z0-9.-]/g, "_")}-`;
  const file = path.join(/*turbopackIgnore: true*/ dir, `${prefix}${stamp}.pdf`);

  try {
    const info = await stat(file);
    if (info.size > 0) return { file, size: info.size, catalogue };
  } catch {
    /* not generated yet */
  }

  // One build per file at a time, even if many visitors download at once.
  let job = inflight.get(file);
  if (!job) {
    job = (async () => {
      const bytes = await buildPdf(catalogue, products, ctx);
      await mkdir(dir, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, bytes);
      await rename(tmp, file);
      // Remove outdated copies for this domain.
      for (const name of await readdir(dir)) {
        if (name.startsWith(prefix) && name !== path.basename(file) && !name.endsWith(".tmp")) {
          await rm(path.join(/*turbopackIgnore: true*/ dir, name), { force: true });
        }
      }
    })().finally(() => inflight.delete(file));
    inflight.set(file, job);
  }
  await job;
  const info = await stat(file);
  return { file, size: info.size, catalogue };
}
const inflight = new Map<string, Promise<void>>();
// Bump when the PDF layout changes, so cached copies are rebuilt.
const BUILD_VERSION = 2;

// ─── PDF building ────────────────────────────────────────────────────────────

const INK = rgb(0.11, 0.12, 0.14);
const MUTED = rgb(0.42, 0.44, 0.48);
const LINE = rgb(0.86, 0.87, 0.89);
const BRAND = rgb(0.13, 0.55, 0.6);

async function buildPdf(catalogue: LoadedCatalogue, products: CatalogueProduct[], ctx: BuildContext) {
  const src = catalogue.sourcePdf ? sourcePath(catalogue.sourcePdf) : null;
  const doc = src ? await PDFDocument.load(await readFile(src), { ignoreEncryption: true, updateMetadata: false }) : await PDFDocument.create();
  const fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
  const fromProductsOnly = !src || doc.getPageCount() === 0;

  // Page size for generated pages: same as the source PDF, A4 otherwise.
  const size = doc.getPageCount() ? doc.getPage(0).getSize() : { width: 595.28, height: 841.89 };
  const opts: CardOptions = { showQr: catalogue.showQr, showOpenButton: catalogue.showOpenButton };

  // 1) QR hotspots placed by hand on the uploaded PDF's pages.
  const pages = doc.getPages();
  for (const h of catalogue.hotspots) {
    const page = pages[h.page - 1];
    const url = hotspotUrl(h, ctx.baseUrl);
    if (!page || !url) continue;
    const label = catalogue.showLabels ? h.label || h.product?.name || "" : "";
    stampHotspot(doc, page, { x: h.x, y: h.y, size: h.size ?? catalogue.qrSize }, url, label, fonts);
  }

  // 2) Generated pages: a cover (when there's no uploaded PDF), product pages per collection, a back page.
  let insertAt: number;
  if (fromProductsOnly) {
    await drawCoverPage(doc, doc.addPage([size.width, size.height]), catalogue, products.length, ctx, fonts);
    insertAt = doc.getPageCount();
  } else {
    insertAt = catalogue.extraPosition === "END" || doc.getPageCount() < 2 ? doc.getPageCount() : doc.getPageCount() - 1;
  }

  const sections = groupSections(products, !fromProductsOnly && catalogue.productMode === "SELECTED" ? "New arrivals" : null);
  const perPage = 4;
  for (const section of sections) {
    const total = Math.ceil(section.items.length / perPage);
    for (let p = 0; p < total; p++) {
      const page = doc.insertPage(insertAt++, [size.width, size.height]);
      await drawProductPage(doc, page, section.items.slice(p * perPage, p * perPage + perPage), {
        title: catalogue.title,
        section: section.label,
        pageLabel: total > 1 ? `${p + 1} / ${total}` : "",
        ctx,
        fonts,
        card: opts,
      });
    }
  }

  if (fromProductsOnly) drawBackPage(doc, doc.addPage([size.width, size.height]), ctx, opts, fonts);

  doc.setTitle(catalogue.title);
  doc.setSubject(`${catalogue.title} - ${ctx.domain}`);
  doc.setAuthor(ctx.brand.siteName);
  doc.setProducer(ctx.domain);
  doc.setCreator(ctx.domain);
  doc.setModificationDate(new Date());
  return doc.save();
}

type CardOptions = { showQr: boolean; showOpenButton: boolean };

// Consecutive products of the same collection share a section (and its pages).
function groupSections(products: CatalogueProduct[], fixedLabel: string | null) {
  if (fixedLabel) return products.length ? [{ label: fixedLabel, items: products }] : [];
  const out: { label: string; items: CatalogueProduct[] }[] = [];
  for (const p of products) {
    const label = p.category?.name ?? "More products";
    const last = out[out.length - 1];
    if (last && last.label === label) last.items.push(p);
    else out.push({ label, items: [p] });
  }
  return out;
}

type Fonts = { regular: PDFFont; bold: PDFFont };

// A white card with the QR code (and optional label) whose whole area is a clickable link.
function stampHotspot(doc: PDFDocument, page: PDFPage, at: { x: number; y: number; size: number }, url: string, label: string, fonts: Fonts) {
  const box = page.getCropBox();
  const qr = Math.max(28, at.size * box.width);
  const pad = qr * 0.06;
  const fontSize = Math.max(4.5, Math.min(9, qr * 0.11));
  const text = label ? fit(fonts.bold, clean(fonts.bold, label), fontSize, qr + pad * 2 - 4) : "";
  const labelH = text ? fontSize + pad * 1.2 : 0;

  const w = qr + pad * 2;
  const h = qr + pad * 2 + labelH;
  // Stored coordinates are top-left based fractions of the visible page; PDF space is bottom-left.
  const left = clamp(box.x + at.x * box.width, box.x, box.x + box.width - w);
  const top = clamp(box.y + box.height - at.y * box.height, box.y + h, box.y + box.height);
  const bottom = top - h;

  page.drawRectangle({ x: left, y: bottom, width: w, height: h, color: rgb(1, 1, 1), borderColor: LINE, borderWidth: 0.4, opacity: 1 });
  drawQr(page, url, left + pad, top - pad - qr, qr);
  if (text) {
    const tw = fonts.bold.widthOfTextAtSize(text, fontSize);
    page.drawText(text, { x: left + (w - tw) / 2, y: bottom + pad * 0.9, size: fontSize, font: fonts.bold, color: INK });
  }
  addLink(doc, page, [left, bottom, left + w, top], url);
}

// Vector QR (sharp at any zoom/print size), with a 2-module quiet zone included in `size`.
function drawQr(page: PDFPage, text: string, x: number, y: number, size: number) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const quiet = 2;
  const cell = size / (n + quiet * 2);
  page.drawRectangle({ x, y, width: size, height: size, color: rgb(1, 1, 1) });
  for (let row = 0; row < n; row++) {
    let run = -1;
    for (let col = 0; col <= n; col++) {
      const dark = col < n && qr.modules.get(row, col);
      if (dark && run < 0) run = col;
      if (!dark && run >= 0) {
        // Slight overlap avoids hairline gaps between modules in some viewers.
        page.drawRectangle({
          x: x + (quiet + run) * cell,
          y: y + size - (quiet + row + 1) * cell - 0.02,
          width: (col - run) * cell + 0.02,
          height: cell + 0.04,
          color: rgb(0, 0, 0),
        });
        run = -1;
      }
    }
  }
}

function addLink(doc: PDFDocument, page: PDFPage, rect: [number, number, number, number], url: string) {
  const annot = doc.context.register(
    doc.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: rect,
      Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
    }),
  );
  page.node.addAnnot(annot);
}

async function drawCoverPage(
  doc: PDFDocument,
  page: PDFPage,
  catalogue: { title: string; description: string; coverImage: string | null },
  productCount: number,
  ctx: BuildContext,
  fonts: Fonts,
) {
  const { width, height } = page.getSize();
  const m = width * 0.08;
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.975, 0.972, 0.965) });

  // Top: cover photo (cropped to fill) or a brand-coloured block.
  const photoH = height * 0.56;
  const photo = catalogue.coverImage ? await embedImage(doc, catalogue.coverImage, { cover: [Math.round(width * 2), Math.round(photoH * 2)] }) : null;
  if (photo) page.drawImage(photo, { x: 0, y: height - photoH, width, height: photoH });
  else page.drawRectangle({ x: 0, y: height - photoH, width, height: photoH, color: BRAND, opacity: 0.12 });

  // Logo or brand name.
  let y = height - photoH - m * 0.9;
  const logo = ctx.brand.logoUrl ? await embedImage(doc, ctx.brand.logoUrl, { png: true, maxWidth: 600 }) : null;
  if (logo) {
    const h = 34;
    const w = Math.min((logo.width / logo.height) * h, width * 0.5);
    page.drawImage(logo, { x: m, y: y - h, width: w, height: (w / logo.width) * logo.height });
    y -= h + 28;
  } else {
    page.drawText(clean(fonts.bold, ctx.brand.siteName.toUpperCase()), { x: m, y: y - 10, size: 10, font: fonts.bold, color: BRAND });
    y -= 34;
  }

  // Title + description.
  const titleSize = 30;
  for (const line of wrap(fonts.bold, clean(fonts.bold, catalogue.title), titleSize, width - m * 2, 2)) {
    y -= titleSize;
    page.drawText(line, { x: m, y, size: titleSize, font: fonts.bold, color: INK });
    y -= 6;
  }
  const intro = catalogue.description || ctx.brand.tagline;
  if (intro) {
    y -= 10;
    for (const line of wrap(fonts.regular, clean(fonts.regular, intro), 11, width - m * 2, 3)) {
      y -= 15;
      page.drawText(line, { x: m, y, size: 11, font: fonts.regular, color: MUTED });
    }
  }

  // Footer: product count, website link.
  page.drawLine({ start: { x: m, y: m + 26 }, end: { x: width - m, y: m + 26 }, thickness: 0.5, color: LINE });
  page.drawText(`${productCount} products  ·  ${new Date().getFullYear()}`, { x: m, y: m + 8, size: 9, font: fonts.regular, color: MUTED });
  const w = fonts.bold.widthOfTextAtSize(ctx.domain, 10);
  page.drawText(ctx.domain, { x: width - m - w, y: m + 8, size: 10, font: fonts.bold, color: BRAND });
  addLink(doc, page, [width - m - w, m + 4, width - m, m + 20], ctx.baseUrl);
}

function drawBackPage(doc: PDFDocument, page: PDFPage, ctx: BuildContext, opts: CardOptions, fonts: Fonts) {
  const { width, height } = page.getSize();
  const m = width * 0.08;
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.975, 0.972, 0.965) });

  let y = height - m - 30;
  page.drawText("GET IN TOUCH", { x: m, y, size: 9, font: fonts.bold, color: BRAND });
  y -= 34;
  page.drawText(fit(fonts.bold, clean(fonts.bold, ctx.brand.siteName), 26, width - m * 2), { x: m, y, size: 26, font: fonts.bold, color: INK });
  y -= 36;

  const { contact } = ctx;
  const rows: [string, string, string | null][] = [
    ["Showroom", contact.address, null],
    ["Hours", contact.hours, null],
    ["Phone", contact.phone, contact.phone ? `tel:${contact.phone.replace(/\s+/g, "")}` : null],
    ["Email", contact.email, contact.email ? `mailto:${contact.email}` : null],
    ["Website", ctx.domain, ctx.baseUrl],
  ];
  for (const [label, value, href] of rows) {
    if (!value) continue;
    page.drawText(label.toUpperCase(), { x: m, y, size: 7.5, font: fonts.bold, color: MUTED });
    y -= 14;
    for (const line of wrap(fonts.regular, clean(fonts.regular, value), 12, width - m * 2, 4)) {
      page.drawText(line, { x: m, y, size: 12, font: fonts.regular, color: href ? BRAND : INK });
      if (href) addLink(doc, page, [m, y - 3, m + fonts.regular.widthOfTextAtSize(line, 12), y + 12], href);
      y -= 16;
    }
    y -= 12;
  }

  if (opts.showQr) {
    const qr = width * 0.22;
    drawQr(page, ctx.baseUrl, width - m - qr, m + 20, qr);
    addLink(doc, page, [width - m - qr, m + 20, width - m, m + 20 + qr], ctx.baseUrl);
    const t = "Scan to visit our website";
    page.drawText(t, { x: width - m - qr + (qr - fonts.regular.widthOfTextAtSize(t, 7)) / 2, y: m + 8, size: 7, font: fonts.regular, color: MUTED });
  }
  if (ctx.brand.footerText) {
    for (const [i, line] of wrap(fonts.regular, clean(fonts.regular, ctx.brand.footerText), 9, width * 0.5, 3).entries()) {
      page.drawText(line, { x: m, y: m + 40 - i * 12, size: 9, font: fonts.regular, color: MUTED });
    }
  }
}

async function drawProductPage(
  doc: PDFDocument,
  page: PDFPage,
  products: CatalogueProduct[],
  opts: { title: string; section: string; pageLabel: string; ctx: BuildContext; fonts: Fonts; card: CardOptions },
) {
  const { width, height } = page.getSize();
  const { regular, bold } = opts.fonts;
  const { baseUrl, domain } = opts.ctx;
  const m = width * 0.06;

  // Header: collection name + catalogue title.
  page.drawText(fit(bold, clean(bold, opts.section.toUpperCase()), 8, width - m * 2 - 60), { x: m, y: height - m - 4, size: 8, font: bold, color: BRAND });
  page.drawText(fit(bold, clean(bold, opts.title), 16, width - m * 2 - 60), { x: m, y: height - m - 22, size: 16, font: bold, color: INK });
  if (opts.pageLabel) {
    const w = regular.widthOfTextAtSize(opts.pageLabel, 8);
    page.drawText(opts.pageLabel, { x: width - m - w, y: height - m - 4, size: 8, font: regular, color: MUTED });
  }
  page.drawLine({ start: { x: m, y: height - m - 32 }, end: { x: width - m, y: height - m - 32 }, thickness: 0.5, color: LINE });

  // Footer: website link.
  page.drawText(domain, { x: m, y: m * 0.6, size: 8, font: regular, color: MUTED });
  addLink(doc, page, [m, m * 0.6 - 2, m + regular.widthOfTextAtSize(domain, 8), m * 0.6 + 8], baseUrl);

  // 2 × 2 grid
  const gap = width * 0.035;
  const top = height - m - 44;
  const bottom = m * 0.6 + 18;
  const cw = (width - m * 2 - gap) / 2;
  const ch = (top - bottom - gap) / 2;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const x = m + (i % 2) * (cw + gap);
    const yTop = top - Math.floor(i / 2) * (ch + gap);
    const yBottom = yTop - ch;
    const url = `${baseUrl}/products/${p.slug}`;

    page.drawRectangle({ x, y: yBottom, width: cw, height: ch, color: rgb(1, 1, 1), borderColor: LINE, borderWidth: 0.6 });

    // Product photo (clickable).
    const imgH = ch * 0.52;
    const image = await embedImage(doc, p.coverImage, { maxWidth: 900 });
    if (image) {
      const scale = Math.min((cw - 20) / image.width, (imgH - 16) / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      page.drawImage(image, { x: x + (cw - w) / 2, y: yTop - 8 - (imgH - 16 + h) / 2, width: w, height: h });
    } else {
      page.drawRectangle({ x: x + 10, y: yTop - imgH + 8, width: cw - 20, height: imgH - 16, color: rgb(0.95, 0.95, 0.95) });
    }
    addLink(doc, page, [x, yTop - imgH, x + cw, yTop], url);

    // Bottom row: QR on the right, "View product" button on the left.
    const qrSize = opts.card.showQr ? Math.min(cw * 0.3, ch * 0.24) : 0;
    const qx = x + cw - 12 - qrSize;
    const qy = yBottom + 18;
    if (opts.card.showQr) {
      drawQr(page, url, qx, qy, qrSize);
      const scan = "Scan for details";
      page.drawText(scan, { x: qx + (qrSize - regular.widthOfTextAtSize(scan, 6)) / 2, y: qy - 8, size: 6, font: regular, color: MUTED });
      addLink(doc, page, [qx, qy - 10, qx + qrSize, qy + qrSize], url);
    }
    const btnH = 18;
    if (opts.card.showOpenButton) {
      const label = "View product  >";
      const bw = bold.widthOfTextAtSize(label, 7.5) + 20;
      const by = yBottom + 12;
      page.drawRectangle({ x: x + 12, y: by, width: bw, height: btnH, color: BRAND });
      page.drawText(label, { x: x + 22, y: by + 5.5, size: 7.5, font: bold, color: rgb(1, 1, 1) });
      addLink(doc, page, [x + 12, by, x + 12 + bw, by + btnH], url);
    }

    // Text.
    const textW = cw - 24 - (qrSize ? qrSize + 8 : 0);
    const textFloor = yBottom + (opts.card.showOpenButton ? 12 + btnH + 8 : 12);
    let ty = yTop - imgH - 14;
    if (p.category?.name) {
      page.drawText(fit(regular, clean(regular, p.category.name.toUpperCase()), 6.5, cw - 24), { x: x + 12, y: ty, size: 6.5, font: regular, color: BRAND });
      ty -= 13;
    }
    page.drawText(fit(bold, clean(bold, p.name), 12, cw - 24), { x: x + 12, y: ty, size: 12, font: bold, color: INK });
    ty -= 12;
    if (p.code) {
      page.drawText(fit(regular, clean(regular, `Code: ${p.code}`), 8, cw - 24), { x: x + 12, y: ty, size: 8, font: regular, color: MUTED });
      ty -= 11;
    }
    const specs = asArray(p.specs, pickSpec)
      .filter((s) => s.value && s.label.toLowerCase() !== "category")
      .slice(0, 4);
    for (const s of specs) {
      if (ty < textFloor) break;
      page.drawText(fit(regular, clean(regular, `${s.label}: ${s.value}`), 7, textW), { x: x + 12, y: ty, size: 7, font: regular, color: INK });
      ty -= 10;
    }
  }
}

// Loads a site image (public/ or uploads) into the PDF: JPEG by default, PNG to keep transparency (logos).
async function embedImage(doc: PDFDocument, url: string | null, opts: { maxWidth?: number; png?: boolean; cover?: [number, number] }) {
  const file = url ? localImagePath(url) : null;
  if (!file) return null;
  try {
    let img = sharp(await readFile(file));
    img = opts.cover
      ? img.resize({ width: opts.cover[0], height: opts.cover[1], fit: "cover" })
      : img.resize({ width: opts.maxWidth ?? 900, height: opts.maxWidth ?? 900, fit: "inside", withoutEnlargement: true });
    if (opts.png) return await doc.embedPng(await img.png().toBuffer());
    return await doc.embedJpg(await img.flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer());
  } catch {
    return null;
  }
}

const PUBLIC_DIR = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public");
function localImagePath(url: string) {
  if (/^https?:\/\//.test(url)) return null;
  const clean = url.split("?")[0];
  if (clean.startsWith("/media/")) return resolveMediaPath(clean.slice("/media/".length).split("/"));
  const target = path.resolve(/*turbopackIgnore: true*/ PUBLIC_DIR, "." + clean);
  return target.startsWith(PUBLIC_DIR + path.sep) ? target : null;
}

// ─── text helpers (standard PDF fonts only cover Latin-1 / WinAnsi) ──────────

const REPLACE: Record<string, string> = { "’": "'", "‘": "'", "“": '"', "”": '"', "—": "-", "–": "-", "…": "...", " ": " " };
const okCache = new WeakMap<PDFFont, Map<string, boolean>>();

function clean(font: PDFFont, text: string) {
  let cache = okCache.get(font);
  if (!cache) okCache.set(font, (cache = new Map()));
  let out = "";
  for (const raw of text.replace(/\s+/g, " ")) {
    const ch = REPLACE[raw] ?? raw;
    let ok = cache.get(ch);
    if (ok === undefined) {
      try {
        font.encodeText(ch);
        font.widthOfTextAtSize(ch, 10);
        ok = true;
      } catch {
        ok = false;
      }
      cache.set(ch, ok);
    }
    out += ok ? ch : "";
  }
  return out.trim();
}

function fit(font: PDFFont, text: string, size: number, max: number) {
  if (font.widthOfTextAtSize(text, size) <= max) return text;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}

// Splits text into lines that fit `max` width (last line is shortened with "...").
function wrap(font: PDFFont, text: string, size: number, max: number, maxLines: number) {
  const lines: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= max || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = fit(font, `${lines[maxLines - 1]}...`, size, max);
  }
  return lines.map((l) => fit(font, l, size, max));
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));
