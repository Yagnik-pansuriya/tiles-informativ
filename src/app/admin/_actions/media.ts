"use server";

import { unlink } from "node:fs/promises";
import { db } from "@/lib/db";
import { getCurrentAdmin, requireAdmin } from "@/lib/auth/dal";
import { resolveMediaPath } from "@/lib/storage";
import { logActivity, str } from "./helpers";

export type MediaItem = { id: string; url: string; fileName: string; kind: string; size: number; alt: string; mimeType: string };

export async function listMediaAction(kind?: string): Promise<MediaItem[]> {
  const admin = await getCurrentAdmin();
  if (!admin) return [];
  const rows = await db.mediaAsset.findMany({
    where: kind ? { kind } : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return rows.map(({ id, url, fileName, kind, size, alt, mimeType }) => ({ id, url, fileName, kind, size, alt, mimeType }));
}

export async function updateMediaAltAction(formData: FormData) {
  await requireAdmin();
  await db.mediaAsset.update({ where: { id: str(formData, "id") }, data: { alt: str(formData, "alt").slice(0, 300) } });
}

export async function deleteMediaAction(formData: FormData) {
  const admin = await requireAdmin();
  const asset = await db.mediaAsset.findUnique({ where: { id: str(formData, "id") } });
  if (!asset) return;
  const file = resolveMediaPath(asset.url.replace(/^\/media\//, "").split("/"));
  if (file) await unlink(file).catch(() => {});
  await db.mediaAsset.delete({ where: { id: asset.id } });
  await logActivity(admin.id, "delete", "media", asset.id, asset.fileName);
}
