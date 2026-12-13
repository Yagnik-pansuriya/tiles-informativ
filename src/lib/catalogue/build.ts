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

const extraProductIds = (c: { extraProducts: unknown }) => asStringArray(c.extraProducts);

const loadExtraProducts = async (ids: string[]) => {
  if (!ids.length) return [];
  const rows = await db.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, slug: true, name: true, code: true, tagline: true, coverImage: true, specs: true, updatedAt: true, category: { select: { name: true } } },
  });
  // Keep the admin's order.
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r) => !!r);
};
type ExtraProduct = Awaited<ReturnType<typeof loadExtraProducts>>[number];

// Returns the generated PDF for this domain, building it once and reusing it until anything changes:
// the catalogue (version), its hotspots, or the products it links to (their slugs/names live in the PDF).
export async function getCataloguePdf(catalogueId: string, domain: string, baseUrl: string) {
  const catalogue = await loadCatalogue(catalogueId);
  if (!catalogue) return null;
  const extras = await loadExtraProducts(extraProductIds(catalogue));

  const stamp = createHash("sha1")
    .update(
      JSON.stringify([
        catalogue.version,
        catalogue.updatedAt.getTime(),
        catalogue.hotspots.map((h) => [h.id, h.updatedAt.getTime(), h.product?.updatedAt.getTime()]),
        extras.map((p) => [p.id, p.updatedAt.getTime()]),
        baseUrl,
      ]),
    )
    .digest("hex")
    .slice(0, 16);
  const dir = path.join(/*turbopackIgnore: true*/ CACHE_DIR, catalogue.id);
  const file = path.join(/*turbopackIgnore: true*/ dir, `${domain.replace(/[^a-z0-9.-]/g, "_")}-${stamp}.pdf`);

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
      const bytes = await buildPdf(catalogue, extras, baseUrl, domain);
      await mkdir(dir, { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      await writeFile(tmp, bytes);
      await rename(tmp, file);
      // Remove outdated copies for this domain.
      const prefix = `${domain.replace(/[^a-z0-9.-]/g, "_")}-`;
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

// ─── PDF building ────────────────────────────────────────────────────────────

const INK = rgb(0.11, 0.12, 0.14);
const MUTED = rgb(0.42, 0.44, 0.48);
const LINE = rgb(0.86, 0.87, 0.89);
const BRAND = rgb(0.13, 0.55, 0.6);

async function buildPdf(catalogue: LoadedCatalogue, extras: ExtraProduct[], baseUrl: string, domain: string) {
  let doc: PDFDocument;
  const src = catalogue.sourcePdf ? sourcePath(catalogue.sourcePdf) : null;
  if (src) {
    doc = await PDFDocument.load(await readFile(src), { ignoreEncryption: true, updateMetadata: false });
  } else {
    doc = await PDFDocument.create();
  }
  const fonts = { regular: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };

  // Page size for generated pages: same as the source, A4 otherwise.
  const first = doc.getPageCount() ? doc.getPage(0).getSize() : { width: 595.28, height: 841.89 };
  if (!doc.getPageCount()) drawCoverPage(doc.addPage([first.width, first.height]), catalogue.title, domain, fonts);

  // 1) QR hotspots on the original pages.
  const pages = doc.getPages();
  for (const h of catalogue.hotspots) {
    const page = pages[h.page - 1];
    const url = hotspotUrl(h, baseUrl);
    if (!page || !url) continue;
    const label = catalogue.showLabels ? h.label || h.product?.name || "" : "";
    stampHotspot(doc, page, { x: h.x, y: h.y, size: h.size ?? catalogue.qrSize }, url, label, fonts);
  }

  // 2) Generated pages for extra products (new arrivals), 4 per page.
  if (extras.length) {
    const perPage = 4;
    const insertAt = catalogue.extraPosition === "END" || doc.getPageCount() < 2 ? doc.getPageCount() : doc.getPageCount() - 1;
    const total = Math.ceil(extras.length / perPage);
    for (let p = 0; p < total; p++) {
      const page = doc.insertPage(insertAt + p, [first.width, first.height]);
      await drawProductPage(doc, page, extras.slice(p * perPage, p * perPage + perPage), {
        title: catalogue.title,
        baseUrl,
        domain,
        pageLabel: total > 1 ? `${p + 1} / ${total}` : "",
        fonts,
      });
    }
  }

  doc.setTitle(catalogue.title);
  doc.setSubject(`${catalogue.title} — ${domain}`);
  doc.setProducer(domain);
  doc.setCreator(domain);
  doc.setModificationDate(new Date());
  return doc.save();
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

function drawCoverPage(page: PDFPage, title: string, domain: string, fonts: Fonts) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.97, 0.97, 0.96) });
  const size = Math.min(40, (width - 80) / Math.max(8, title.length * 0.55));
  page.drawText(clean(fonts.bold, title), { x: 40, y: height / 2, size, font: fonts.bold, color: INK });
  page.drawText(domain, { x: 40, y: height / 2 - 28, size: 12, font: fonts.regular, color: BRAND });
}

async function drawProductPage(
  doc: PDFDocument,
  page: PDFPage,
  products: ExtraProduct[],
  opts: { title: string; baseUrl: string; domain: string; pageLabel: string; fonts: Fonts },
) {
  const { width, height } = page.getSize();
  const { regular, bold } = opts.fonts;
  const m = width * 0.06;

  // Header
  page.drawText("NEW ARRIVALS", { x: m, y: height - m - 4, size: 8, font: bold, color: BRAND });
  page.drawText(fit(bold, clean(bold, opts.title), 16, width - m * 2 - 60), { x: m, y: height - m - 22, size: 16, font: bold, color: INK });
  if (opts.pageLabel) {
    const w = regular.widthOfTextAtSize(opts.pageLabel, 8);
    page.drawText(opts.pageLabel, { x: width - m - w, y: height - m - 4, size: 8, font: regular, color: MUTED });
  }
  page.drawLine({ start: { x: m, y: height - m - 32 }, end: { x: width - m, y: height - m - 32 }, thickness: 0.5, color: LINE });

  // Footer
  const footer = opts.domain;
  page.drawText(footer, { x: m, y: m * 0.6, size: 8, font: regular, color: MUTED });
  addLink(doc, page, [m, m * 0.6 - 2, m + regular.widthOfTextAtSize(footer, 8), m * 0.6 + 8], opts.baseUrl);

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
    const url = `${opts.baseUrl}/products/${p.slug}`;

    page.drawRectangle({ x, y: yTop - ch, width: cw, height: ch, color: rgb(1, 1, 1), borderColor: LINE, borderWidth: 0.6 });

    // Product photo
    const imgH = ch * 0.52;
    const image = await embedProductImage(doc, p.coverImage);
    if (image) {
      const scale = Math.min((cw - 20) / image.width, (imgH - 16) / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      page.drawImage(image, { x: x + (cw - w) / 2, y: yTop - 8 - (imgH - 16 + h) / 2, width: w, height: h });
    } else {
      page.drawRectangle({ x: x + 10, y: yTop - imgH + 8, width: cw - 20, height: imgH - 16, color: rgb(0.95, 0.95, 0.95) });
    }

    // Text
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
    const qrSize = Math.min(cw * 0.3, ch * 0.24);
    const textW = cw - 24 - qrSize - 8;
    const specs = asArray(p.specs, pickSpec)
      .filter((s) => s.value && s.label.toLowerCase() !== "category")
      .slice(0, 4);
    for (const s of specs) {
      if (ty < yTop - ch + 12) break;
      page.drawText(fit(regular, clean(regular, `${s.label}: ${s.value}`), 7, textW), { x: x + 12, y: ty, size: 7, font: regular, color: INK });
      ty -= 10;
    }

    // QR + link
    const qx = x + cw - 12 - qrSize;
    const qy = yTop - ch + 18;
    drawQr(page, url, qx, qy, qrSize);
    const scan = "Scan for details";
    page.drawText(scan, { x: qx + (qrSize - regular.widthOfTextAtSize(scan, 6)) / 2, y: qy - 8, size: 6, font: regular, color: MUTED });
    addLink(doc, page, [qx, qy - 10, qx + qrSize, qy + qrSize], url);
    addLink(doc, page, [x, yTop - imgH, x + cw, yTop], url);
  }
}

async function embedProductImage(doc: PDFDocument, url: string | null) {
  const file = url ? localImagePath(url) : null;
  if (!file) return null;
  try {
    const jpg = await sharp(await readFile(file))
      .resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return await doc.embedJpg(jpg);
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

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));
