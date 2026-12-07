"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { TAGS } from "@/lib/cache-tags";
import { bool, done, fail, jsonField, logActivity, optStr, slugify, str, zodErrors } from "./helpers";
import type { ActionState } from "./types";

const list = <T extends z.ZodType>(item: T) => z.array(item).max(50).catch([]).default([]);
const text = z.string().trim().max(2000).catch("").default("");

const featureSchema = list(z.object({ title: text, description: text }));
const specSchema = list(z.object({ label: text, value: text }));
const finishSchema = list(z.object({ name: text, hex: z.string().regex(/^#[0-9a-fA-F]{6}$/).catch("#ffffff") }));
const highlightSchema = list(z.object({ title: text, body: text, image: z.string().trim().max(500).optional() }));
const gallerySchema = list(z.string().trim().min(1).max(500));

const productSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  code: z.string().trim().max(60).nullable(),
  tagline: z.string().trim().max(160),
  shortDescription: z.string().trim().max(400),
  description: z.string().trim().max(10000),
  categoryId: z.string().nullable(),
  coverImage: z.string().trim().max(500).nullable(),
  modelUrl: z.string().trim().max(500).nullable(),
  modelScale: z.coerce.number().min(0.2).max(3).catch(1),
  order: z.coerce.number().int().min(0).max(100000).catch(0),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  seoTitle: z.string().trim().max(120).nullable(),
  seoDescription: z.string().trim().max(320).nullable(),
  seoKeywords: z.string().trim().max(500).nullable(),
  ogImage: z.string().trim().max(500).nullable(),
  canonicalUrl: z.string().trim().max(500).url("Canonical must be a full URL").nullable().or(z.literal(null)),
  noIndex: z.boolean(),
});

const clean = <T extends { title?: string; label?: string; name?: string }>(items: T[]) =>
  items.filter((i) => (i.title ?? i.label ?? i.name ?? "").length > 0);

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = str(formData, "id") || null;
  const name = str(formData, "name");

  const parsed = productSchema.safeParse({
    name,
    slug: str(formData, "slug") || slugify(name),
    code: optStr(formData, "code"),
    tagline: str(formData, "tagline"),
    shortDescription: str(formData, "shortDescription"),
    description: str(formData, "description"),
    categoryId: optStr(formData, "categoryId"),
    coverImage: optStr(formData, "coverImage"),
    modelUrl: optStr(formData, "modelUrl"),
    modelScale: formData.get("modelScale"),
    order: formData.get("order"),
    isFeatured: bool(formData, "isFeatured"),
    isPublished: bool(formData, "isPublished"),
    seoTitle: optStr(formData, "seoTitle"),
    seoDescription: optStr(formData, "seoDescription"),
    seoKeywords: optStr(formData, "seoKeywords"),
    ogImage: optStr(formData, "ogImage"),
    canonicalUrl: optStr(formData, "canonicalUrl"),
    noIndex: bool(formData, "noIndex"),
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));

  const data = {
    ...parsed.data,
    gallery: jsonField(formData, "gallery", gallerySchema),
    features: clean(jsonField(formData, "features", featureSchema)),
    specs: clean(jsonField(formData, "specs", specSchema)),
    finishes: clean(jsonField(formData, "finishes", finishSchema)),
    highlights: clean(jsonField(formData, "highlights", highlightSchema)),
  };

  const clash = await db.product.findFirst({ where: { slug: data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail("Another product already uses this URL slug.", { slug: "Slug already in use" });

  const saved = id ? await db.product.update({ where: { id }, data }) : await db.product.create({ data });
  await logActivity(admin.id, id ? "update" : "create", "product", saved.id, saved.name);
  updateTag(TAGS.products);
  updateTag(TAGS.categories);

  if (!id) redirect(`/admin/products/${saved.id}?created=1`);
  return done("Product saved.");
}

export async function deleteProductAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const product = await db.product.delete({ where: { id } }).catch(() => null);
  if (product) {
    await logActivity(admin.id, "delete", "product", id, product.name);
    updateTag(TAGS.products);
    updateTag(TAGS.categories);
  }
  redirect("/admin/products?deleted=1");
}

export async function toggleProductAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const field = str(formData, "field") === "isFeatured" ? "isFeatured" : "isPublished";
  const product = await db.product.findUnique({ where: { id } });
  if (!product) return;
  await db.product.update({ where: { id }, data: { [field]: !product[field] } });
  await logActivity(admin.id, "update", "product", id, `${product.name}: ${field} → ${!product[field]}`);
  updateTag(TAGS.products);
  updateTag(TAGS.categories);
}

export async function duplicateProductAction(formData: FormData) {
  const admin = await requireAdmin();
  const source = await db.product.findUnique({ where: { id: str(formData, "id") } });
  if (!source) return;
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = source;
  let slug = `${source.slug}-copy`;
  for (let n = 2; await db.product.findUnique({ where: { slug } }); n++) slug = `${source.slug}-copy-${n}`;
  const copy = await db.product.create({
    data: {
      ...rest,
      gallery: rest.gallery ?? [],
      features: rest.features ?? [],
      specs: rest.specs ?? [],
      finishes: rest.finishes ?? [],
      highlights: rest.highlights ?? [],
      name: `${source.name} (copy)`,
      slug,
      isPublished: false,
    },
  });
  await logActivity(admin.id, "create", "product", copy.id, `Duplicated ${source.name}`);
  updateTag(TAGS.products);
  redirect(`/admin/products/${copy.id}`);
}
