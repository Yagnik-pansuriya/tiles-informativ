"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { TAGS } from "@/lib/cache-tags";
import { parseSettingsGroup, SETTINGS_KEYS, type SettingsKey } from "@/lib/settings-schema";
import { done, fail, logActivity, str } from "./helpers";
import type { ActionState } from "./types";

// Saves one or more settings groups from a JSON payload: { brand: {...}, theme: {...} }.
export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(str(formData, "payload"));
  } catch {
    return fail("Invalid settings payload.");
  }

  const keys = Object.keys(payload).filter((k): k is SettingsKey => (SETTINGS_KEYS as string[]).includes(k));
  if (!keys.length) return fail("Nothing to save.");

  for (const key of keys) {
    const value = parseSettingsGroup(key, payload[key]);
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  await logActivity(admin.id, "update", "settings", null, keys.join(", "));
  updateTag(TAGS.settings);
  return done("Settings saved. The live site is updated.");
}

const pageSeoSchema = z.object({
  path: z.enum(["/", "/products", "/collections", "/about", "/contact"]),
  title: z.string().trim().max(120).nullable(),
  description: z.string().trim().max(320).nullable(),
  keywords: z.string().trim().max(500).nullable(),
  ogImage: z.string().trim().max(500).nullable(),
  noIndex: z.boolean(),
});

export async function savePageSeoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = pageSeoSchema.safeParse({
    path: str(formData, "path"),
    title: str(formData, "seoTitle") || null,
    description: str(formData, "seoDescription") || null,
    keywords: str(formData, "seoKeywords") || null,
    ogImage: str(formData, "ogImage") || null,
    noIndex: formData.get("noIndex") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { path, ...data } = parsed.data;
  await db.pageSeo.upsert({ where: { path }, update: data, create: { path, ...data } });
  await logActivity(admin.id, "update", "seo", path, `Page SEO for ${path}`);
  updateTag(TAGS.seo);
  return done(`SEO for ${path} saved.`);
}
