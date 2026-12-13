"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/dal";
import { clearGenerated, removeFile } from "@/lib/catalogue/build";
import { isValidDomain, normalizeDomain } from "@/lib/catalogue/links";
import { TAGS } from "@/lib/cache-tags";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { bool, done, fail, jsonField, logActivity, slugify, str, zodErrors } from "./helpers";
import type { ActionState } from "./types";

const fileNameOf = (s: string) =>
  (s.replace(/\.pdf$/i, "").replace(/[^\w\- .()]+/g, "").trim().slice(0, 100) || "catalogue") + ".pdf";

const catalogueSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(120),
  slug: z.string().trim().min(1, "Slug is required").max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(1000),
  fileName: z.string().transform(fileNameOf),
  isActive: z.boolean(),
  order: z.coerce.number().int().min(0).catch(0),
  qrSize: z.coerce.number().min(0.03).max(0.3).catch(0.075),
  showLabels: z.boolean(),
  extraPosition: z.enum(["BEFORE_LAST", "END"]).catch("BEFORE_LAST"),
  productMode: z.enum(["ACTIVE", "ALL", "SELECTED"]).catch("SELECTED"),
  showQr: z.boolean(),
  showOpenButton: z.boolean(),
  coverImage: z.string().trim().max(500).nullable(),
});

export async function createCatalogueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const title = str(formData, "name");
  const parsed = catalogueSchema.safeParse({
    title,
    slug: str(formData, "slug") || slugify(title),
    description: str(formData, "description"),
    fileName: str(formData, "fileName") || title,
    isActive: true,
    order: 0,
    qrSize: 0.075,
    showLabels: true,
    extraPosition: "BEFORE_LAST",
    // "From my products" (default) or "Upload a PDF".
    productMode: str(formData, "source") === "pdf" ? "SELECTED" : "ACTIVE",
    showQr: true,
    showOpenButton: true,
    coverImage: null,
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", renameTitle(zodErrors(parsed.error)));
  if (await db.catalogue.findUnique({ where: { slug: parsed.data.slug } })) return fail("Another catalogue already uses this slug.", { slug: "Slug already in use" });

  const created = await db.catalogue.create({ data: parsed.data });
  await logActivity(admin.id, "create", "catalogue", created.id, created.title);
  updateTag(TAGS.catalogues);
  redirect(`/admin/catalogue/${created.id}?created=1`);
}

// NameSlugFields posts the title as "name".
const renameTitle = (errors: Record<string, string>) => (errors.title ? { ...errors, name: errors.title } : errors);

export async function saveCatalogueAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const title = str(formData, "name");
  const parsed = catalogueSchema.safeParse({
    title,
    slug: str(formData, "slug") || slugify(title),
    description: str(formData, "description"),
    fileName: str(formData, "fileName") || title,
    isActive: bool(formData, "isActive"),
    order: formData.get("order"),
    qrSize: Number(formData.get("qrSize")) / 100,
    showLabels: bool(formData, "showLabels"),
    extraPosition: str(formData, "extraPosition"),
    productMode: str(formData, "productMode"),
    showQr: bool(formData, "showQr"),
    showOpenButton: bool(formData, "showOpenButton"),
    coverImage: str(formData, "coverImage") || null,
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", renameTitle(zodErrors(parsed.error)));
  if (await db.catalogue.findFirst({ where: { slug: parsed.data.slug, NOT: { id } } })) {
    return fail("Another catalogue already uses this slug.", { slug: "Slug already in use" });
  }

  const extraProducts = jsonField(formData, "extraProducts", z.array(z.string()).max(500).catch([]));
  const existing = extraProducts.length ? await db.product.findMany({ where: { id: { in: extraProducts } }, select: { id: true } }) : [];
  const valid = new Set(existing.map((p) => p.id));

  const saved = await db.catalogue.update({
    where: { id },
    data: { ...parsed.data, extraProducts: [...new Set(extraProducts)].filter((p) => valid.has(p)), version: { increment: 1 } },
  });
  await logActivity(admin.id, "update", "catalogue", id, saved.title);
  updateTag(TAGS.catalogues);
  return done("Catalogue saved. New downloads use these settings.");
}

// One click: a catalogue of every active product, grouped by collection, with QR codes and buttons.
export async function createProductCatalogueAction() {
  const admin = await requireAdmin();
  const { brand } = await getSettings();
  let slug = "product-catalogue";
  for (let i = 2; await db.catalogue.findUnique({ where: { slug } }); i++) slug = `product-catalogue-${i}`;
  const title = `${brand.siteName} Product Catalogue`;
  const created = await db.catalogue.create({
    data: { title, slug, fileName: fileNameOf(`${brand.siteName} Catalogue ${new Date().getFullYear()}`), productMode: "ACTIVE" },
  });
  await logActivity(admin.id, "create", "catalogue", created.id, created.title);
  updateTag(TAGS.catalogues);
  redirect(`/admin/catalogue/${created.id}?created=1`);
}

export async function toggleCatalogueActiveAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const current = await db.catalogue.findUnique({ where: { id }, select: { isActive: true } });
  if (!current) return;
  const c = await db.catalogue.update({ where: { id }, data: { isActive: !current.isActive } });
  await logActivity(admin.id, "update", "catalogue", id, `${c.title} → ${c.isActive ? "active" : "inactive"}`);
  updateTag(TAGS.catalogues);
}

export async function deleteCatalogueAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const c = await db.catalogue.delete({ where: { id } }).catch(() => null);
  if (c) {
    await removeFile(c.sourcePdf);
    await clearGenerated(c.id);
    await logActivity(admin.id, "delete", "catalogue", id, c.title);
    updateTag(TAGS.catalogues);
  }
  redirect("/admin/catalogue?deleted=1");
}

export async function setCatalogueCoverAction(id: string, url: string | null) {
  await requireAdmin();
  if (url && !/^\/(media|catalogue)\//.test(url)) return;
  await db.catalogue.update({ where: { id }, data: { coverImage: url } });
  updateTag(TAGS.catalogues);
}

// ─── QR hotspots (called directly from the page editor) ──────────────────────

const hotspotSchema = z.object({
  id: z.string().optional(),
  catalogueId: z.string().min(1),
  page: z.number().int().min(1).max(5000),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  size: z.number().min(0.03).max(0.3).nullable(),
  label: z.string().trim().max(80),
  productId: z.string().nullable(),
  linkPath: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .refine((v) => !v || v.startsWith("/") || /^https?:\/\/\S+$/i.test(v), "Link must start with / or http(s)://"),
  isActive: z.boolean(),
});
export type HotspotInput = z.infer<typeof hotspotSchema>;

export type SavedHotspot = {
  id: string;
  page: number;
  x: number;
  y: number;
  size: number | null;
  label: string;
  productId: string | null;
  linkPath: string | null;
  isActive: boolean;
};

export async function saveHotspotAction(input: HotspotInput): Promise<{ ok: true; hotspot: SavedHotspot } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const parsed = hotspotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid QR settings" };
  const { id, catalogueId, ...data } = parsed.data;
  if (!data.productId && !data.linkPath) return { ok: false, error: "Choose a product or enter a link." };
  if (data.productId && !(await db.product.findUnique({ where: { id: data.productId }, select: { id: true } }))) {
    return { ok: false, error: "That product no longer exists." };
  }

  const catalogue = await db.catalogue.findUnique({ where: { id: catalogueId }, select: { id: true } });
  if (!catalogue) return { ok: false, error: "Catalogue not found." };

  const select = { id: true, page: true, x: true, y: true, size: true, label: true, productId: true, linkPath: true, isActive: true } as const;
  const hotspot = id
    ? await db.catalogueHotspot.update({ where: { id, catalogueId }, data, select })
    : await db.catalogueHotspot.create({ data: { ...data, catalogueId }, select });
  await db.catalogue.update({ where: { id: catalogueId }, data: { version: { increment: 1 } } });
  if (!id) await logActivity(admin.id, "create", "catalogue-qr", hotspot.id, `QR on page ${hotspot.page}`);
  updateTag(TAGS.catalogues);
  return { ok: true, hotspot };
}

export async function deleteHotspotAction(catalogueId: string, id: string) {
  const admin = await requireAdmin();
  const removed = await db.catalogueHotspot.delete({ where: { id, catalogueId } }).catch(() => null);
  if (removed) {
    await db.catalogue.update({ where: { id: catalogueId }, data: { version: { increment: 1 } } });
    await logActivity(admin.id, "delete", "catalogue-qr", id, `QR on page ${removed.page}`);
    updateTag(TAGS.catalogues);
  }
  return { ok: !!removed };
}

export async function saveCatalogueDomainsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const raw = str(formData, "domains")
    .split(/[\s,]+/)
    .map(normalizeDomain)
    .filter(Boolean);
  const bad = raw.filter((d) => !isValidDomain(d));
  if (bad.length) return fail(`Not a valid domain: ${bad.join(", ")}`);
  const domains = [...new Set(raw)].slice(0, 20);

  const row = await db.setting.findUnique({ where: { key: "catalogue" } });
  const value = { ...((row?.value as object | null) ?? {}), domains, pageTitle: str(formData, "pageTitle"), pageIntro: str(formData, "pageIntro") };
  await db.setting.upsert({ where: { key: "catalogue" }, update: { value }, create: { key: "catalogue", value } });
  await logActivity(admin.id, "update", "settings", null, "catalogue domains");
  updateTag(TAGS.settings);
  return done("Catalogue settings saved.");
}
