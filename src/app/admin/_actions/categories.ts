"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { TAGS } from "@/lib/cache-tags";
import { bool, done, fail, logActivity, optStr, slugify, str, zodErrors } from "./helpers";
import type { ActionState } from "./types";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z.string().trim().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  description: z.string().trim().max(1000),
  image: z.string().trim().max(500).nullable(),
  order: z.coerce.number().int().min(0).catch(0),
  isActive: z.boolean(),
  seoTitle: z.string().trim().max(120).nullable(),
  seoDescription: z.string().trim().max(320).nullable(),
  seoKeywords: z.string().trim().max(500).nullable(),
});

export async function saveCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = str(formData, "id") || null;
  const name = str(formData, "name");
  const parsed = categorySchema.safeParse({
    name,
    slug: str(formData, "slug") || slugify(name),
    description: str(formData, "description"),
    image: optStr(formData, "image"),
    order: formData.get("order"),
    isActive: bool(formData, "isActive"),
    seoTitle: optStr(formData, "seoTitle"),
    seoDescription: optStr(formData, "seoDescription"),
    seoKeywords: optStr(formData, "seoKeywords"),
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));

  const clash = await db.category.findFirst({ where: { slug: parsed.data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail("Another collection already uses this slug.", { slug: "Slug already in use" });

  const saved = id
    ? await db.category.update({ where: { id }, data: parsed.data })
    : await db.category.create({ data: parsed.data });
  await logActivity(admin.id, id ? "update" : "create", "category", saved.id, saved.name);
  updateTag(TAGS.categories);
  updateTag(TAGS.products);
  if (!id) redirect(`/admin/categories/${saved.id}?created=1`);
  return done("Collection saved.");
}

export async function deleteCategoryAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  // Products in this collection are kept and become uncategorised (onDelete: SetNull).
  const category = await db.category.delete({ where: { id } }).catch(() => null);
  if (category) {
    await logActivity(admin.id, "delete", "category", id, category.name);
    updateTag(TAGS.categories);
    updateTag(TAGS.products);
  }
  redirect("/admin/categories?deleted=1");
}

// Quick Active / Inactive switch from the collections list. Inactive collections are hidden on the site.
export async function toggleCategoryActiveAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const current = await db.category.findUnique({ where: { id }, select: { isActive: true } });
  if (!current) return;
  const category = await db.category.update({ where: { id }, data: { isActive: !current.isActive } });
  await logActivity(admin.id, "update", "category", id, `${category.name} → ${category.isActive ? "active" : "inactive"}`);
  updateTag(TAGS.categories);
  updateTag(TAGS.products);
}
