import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import type { ActionState } from "./types";

export function fail(message: string, errors?: Record<string, string>): ActionState {
  return { ok: false, message, errors, at: Date.now() };
}
export function done(message: string): ActionState {
  return { ok: true, message, at: Date.now() };
}

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Parses a JSON string from a hidden form field, validated against a schema.
export function jsonField<T extends z.ZodType>(formData: FormData, name: string, schema: T): z.infer<T> {
  const raw = formData.get(name);
  try {
    return schema.parse(raw ? JSON.parse(String(raw)) : undefined);
  } catch {
    return schema.parse(undefined);
  }
}

export const str = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
export const optStr = (formData: FormData, name: string) => str(formData, name) || null;
export const bool = (formData: FormData, name: string) => formData.get(name) === "on" || formData.get(name) === "true";

export async function logActivity(userId: string, action: string, entity: string, entityId: string | null, summary = "") {
  await db.activityLog.create({ data: { userId, action, entity, entityId, summary } });
}
