import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { db } from "@/lib/db";

// Runtime-configured folder; the turbopackIgnore hints stop the build from tracing the whole project.
export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage/uploads");
const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 80) * 1024 * 1024;

export type MediaKind = "image" | "video" | "model";

const ALLOWED: Record<string, { kind: MediaKind; mime: string }> = {
  jpg: { kind: "image", mime: "image/jpeg" },
  jpeg: { kind: "image", mime: "image/jpeg" },
  png: { kind: "image", mime: "image/png" },
  webp: { kind: "image", mime: "image/webp" },
  avif: { kind: "image", mime: "image/avif" },
  gif: { kind: "image", mime: "image/gif" },
  mp4: { kind: "video", mime: "video/mp4" },
  webm: { kind: "video", mime: "video/webm" },
  glb: { kind: "model", mime: "model/gltf-binary" },
};

export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.entries(ALLOWED).map(([ext, v]) => [ext, v.mime]),
);

export class UploadError extends Error {}

function slugifyName(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "file"
  );
}

// Stores an uploaded file under UPLOAD_DIR/yyyy/mm and records it in the media library.
// Images are re-encoded to WebP (strips metadata, caps size); GLB files are magic-byte checked.
export async function saveUpload(file: File, alt = "") {
  if (file.size === 0) throw new UploadError("Empty file.");
  if (file.size > MAX_BYTES) throw new UploadError(`File is larger than ${process.env.MAX_UPLOAD_MB || 80} MB.`);

  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const type = ALLOWED[ext];
  if (!type) throw new UploadError("Unsupported file type. Use JPG, PNG, WebP, AVIF, GIF, MP4, WebM or GLB.");

  let buffer: Buffer = Buffer.from(await file.arrayBuffer());
  let outExt = ext;
  let mime = type.mime;

  if (type.kind === "image" && ext !== "gif") {
    try {
      buffer = await sharp(buffer)
        .rotate()
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch {
      throw new UploadError("Could not read this image.");
    }
    outExt = "webp";
    mime = "image/webp";
  }
  if (type.kind === "model" && buffer.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new UploadError("This is not a valid binary glTF (.glb) file.");
  }
  if (type.kind === "video" && ext === "mp4" && buffer.subarray(4, 8).toString("ascii") !== "ftyp") {
    throw new UploadError("This is not a valid MP4 file.");
  }

  const now = new Date();
  const sub = path.join(String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"));
  const name = `${slugifyName(file.name)}-${randomUUID().slice(0, 8)}.${outExt}`;
  await mkdir(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, sub), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, sub, name), buffer);

  const url = `/media/${sub.split(path.sep).join("/")}/${name}`;
  return db.mediaAsset.create({
    data: { url, fileName: file.name, mimeType: mime, size: buffer.length, kind: type.kind, alt },
  });
}

// Resolves a /media/... URL to a path inside UPLOAD_DIR (null if it escapes the folder).
export function resolveMediaPath(segments: string[]): string | null {
  const target = path.resolve(/*turbopackIgnore: true*/ UPLOAD_DIR, ...segments);
  return target.startsWith(UPLOAD_DIR + path.sep) ? target : null;
}
