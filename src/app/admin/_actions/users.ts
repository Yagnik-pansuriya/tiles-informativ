"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { hashPassword, passwordProblem } from "@/lib/auth/password";
import { done, fail, logActivity, str } from "./helpers";
import type { ActionState } from "./types";

const userSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(["SUPER_ADMIN", "EDITOR"]),
  password: z.string(),
});

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const problem = passwordProblem(parsed.data.password);
  if (problem) return fail(problem);
  if (await db.adminUser.findUnique({ where: { email: parsed.data.email } })) return fail("A user with this email already exists.");

  const { password, ...rest } = parsed.data;
  const user = await db.adminUser.create({ data: { ...rest, passwordHash: await hashPassword(password) } });
  await logActivity(admin.id, "create", "user", user.id, user.email);
  revalidatePath("/admin/users");
  return done(`${user.name} can now sign in.`);
}

export async function toggleUserAction(formData: FormData) {
  const admin = await requireSuperAdmin();
  const id = str(formData, "id");
  if (id === admin.id) return; // never lock yourself out
  const user = await db.adminUser.findUnique({ where: { id } });
  if (!user) return;
  await db.adminUser.update({ where: { id }, data: { isActive: !user.isActive, tokenVersion: { increment: 1 } } });
  await logActivity(admin.id, "update", "user", id, `${user.email} ${user.isActive ? "deactivated" : "activated"}`);
  revalidatePath("/admin/users");
}

export async function resetUserPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireSuperAdmin();
  const id = str(formData, "id");
  const password = str(formData, "password");
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  const user = await db.adminUser.update({
    where: { id },
    data: { passwordHash: await hashPassword(password), tokenVersion: { increment: 1 }, failedAttempts: 0, lockedUntil: null },
  });
  await logActivity(admin.id, "update", "user", id, `Reset password for ${user.email}`);
  return done(`Password reset for ${user.email}. They have been signed out.`);
}

export async function deleteUserAction(formData: FormData) {
  const admin = await requireSuperAdmin();
  const id = str(formData, "id");
  if (id === admin.id) return;
  const supers = await db.adminUser.count({ where: { role: "SUPER_ADMIN", isActive: true, NOT: { id } } });
  if (supers === 0) return; // keep at least one active super admin
  const user = await db.adminUser.delete({ where: { id } }).catch(() => null);
  if (user) await logActivity(admin.id, "delete", "user", id, user.email);
  revalidatePath("/admin/users");
}
