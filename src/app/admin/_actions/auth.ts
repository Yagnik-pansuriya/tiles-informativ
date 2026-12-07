"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { clearSessionCookie, createSessionCookie, getCurrentAdmin, requireAdmin } from "@/lib/auth/dal";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { fail, done, logActivity } from "./helpers";
import type { ActionState } from "./types";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX = 20;
// A real bcrypt hash so failed lookups take as long as real checks (no user enumeration by timing).
const DUMMY_HASH = "$2b$12$LS6CgvvcSH4kLBuC7XIoCuCeR8z.FDFpSZYos26wYXPu7P6mkptP.";

const ipHits = new Map<string, { count: number; reset: number }>();

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function ipLimited(ip: string) {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || entry.reset < now) {
    ipHits.set(ip, { count: 1, reset: now + IP_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > IP_MAX;
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return fail("Please check the form.", { form: parsed.error.issues[0].message });

  if (ipLimited(await clientIp())) return fail("Too many attempts. Please wait a few minutes and try again.");

  const { email, password } = parsed.data;
  const user = await db.adminUser.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    await verifyPassword(password, DUMMY_HASH);
    return fail("Invalid email or password.");
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return fail(`Account temporarily locked. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`);
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    const attempts = user.failedAttempts + 1;
    await db.adminUser.update({
      where: { id: user.id },
      data:
        attempts >= MAX_ATTEMPTS
          ? { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) }
          : { failedAttempts: attempts },
    });
    return fail(
      attempts >= MAX_ATTEMPTS
        ? `Too many failed attempts. Account locked for ${LOCK_MINUTES} minutes.`
        : "Invalid email or password.",
    );
  }

  await db.adminUser.update({
    where: { id: user.id },
    data: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  await createSessionCookie(user);
  await logActivity(user.id, "login", "auth", user.id, user.email);

  const next = String(formData.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/admin/login");
}

export async function logoutEverywhereAction() {
  const admin = await requireAdmin();
  await db.adminUser.update({ where: { id: admin.id }, data: { tokenVersion: { increment: 1 } } });
  await clearSessionCookie();
  redirect("/admin/login");
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string(),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await getCurrentAdmin();
  if (!admin) return fail("Session expired. Please sign in again.");

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const problem = passwordProblem(parsed.data.next);
  if (problem) return fail(problem);

  const user = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await verifyPassword(parsed.data.current, user.passwordHash))) return fail("Current password is incorrect.");

  // Bump tokenVersion to sign out other devices, then re-issue this device's session.
  const updated = await db.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await hashPassword(parsed.data.next), tokenVersion: { increment: 1 } },
  });
  await createSessionCookie(updated);
  await logActivity(admin.id, "update", "account", admin.id, "Changed password");
  return done("Password updated. Other devices have been signed out.");
}
