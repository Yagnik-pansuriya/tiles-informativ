"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { TAGS } from "@/lib/cache-tags";
import { bool, done, fail, logActivity, optStr, str, zodErrors } from "./helpers";
import type { ActionState } from "./types";

const heroSchema = z
  .object({
    eyebrow: z.string().trim().max(80),
    title: z.string().trim().min(2, "Title is required").max(140),
    subtitle: z.string().trim().max(400),
    mediaType: z.enum(["IMAGE", "VIDEO", "MODEL"]),
    mediaUrl: z.string().trim().max(500).nullable(),
    posterUrl: z.string().trim().max(500).nullable(),
    ctaLabel: z.string().trim().max(40).nullable(),
    ctaHref: z.string().trim().max(300).nullable(),
    overlayOpacity: z.coerce.number().min(0).max(1).catch(0.45),
    align: z.enum(["left", "center"]).catch("left"),
    isActive: z.boolean(),
  })
  .refine((d) => !!d.mediaUrl, { message: "Choose an image, video or 3D model", path: ["mediaUrl"] });

export async function saveHeroAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = str(formData, "id") || null;
  const parsed = heroSchema.safeParse({
    eyebrow: str(formData, "eyebrow"),
    title: str(formData, "title"),
    subtitle: str(formData, "subtitle"),
    mediaType: str(formData, "mediaType"),
    mediaUrl: optStr(formData, "mediaUrl"),
    posterUrl: optStr(formData, "posterUrl"),
    ctaLabel: optStr(formData, "ctaLabel"),
    ctaHref: optStr(formData, "ctaHref"),
    overlayOpacity: formData.get("overlayOpacity"),
    align: str(formData, "align"),
    isActive: bool(formData, "isActive"),
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", zodErrors(parsed.error));

  const order = id ? undefined : ((await db.heroSlide.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;
  const saved = id
    ? await db.heroSlide.update({ where: { id }, data: parsed.data })
    : await db.heroSlide.create({ data: { ...parsed.data, order: order ?? 0 } });
  await logActivity(admin.id, id ? "update" : "create", "hero", saved.id, saved.title);
  updateTag(TAGS.hero);
  if (!id) redirect(`/admin/hero/${saved.id}?created=1`);
  return done("Slide saved.");
}

export async function deleteHeroAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const slide = await db.heroSlide.delete({ where: { id } }).catch(() => null);
  if (slide) await logActivity(admin.id, "delete", "hero", id, slide.title);
  updateTag(TAGS.hero);
  redirect("/admin/hero");
}

export async function toggleHeroAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = str(formData, "id");
  const slide = await db.heroSlide.findUnique({ where: { id } });
  if (!slide) return;
  await db.heroSlide.update({ where: { id }, data: { isActive: !slide.isActive } });
  await logActivity(admin.id, "update", "hero", id, `${slide.title}: ${slide.isActive ? "hidden" : "shown"}`);
  updateTag(TAGS.hero);
}

// Swaps the slide with its neighbour in the given direction.
export async function moveHeroAction(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const dir = str(formData, "dir") === "up" ? -1 : 1;
  const slides = await db.heroSlide.findMany({ orderBy: { order: "asc" } });
  const i = slides.findIndex((s) => s.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= slides.length) return;
  [slides[i], slides[j]] = [slides[j], slides[i]];
  await db.$transaction(slides.map((s, order) => db.heroSlide.update({ where: { id: s.id }, data: { order } })));
  updateTag(TAGS.hero);
}
