// Data access layer for auth: every admin page, action and API route goes
// through these helpers. proxy.ts only does an optimistic redirect.
import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./session";

export type CurrentAdmin = {
  id: string;
  email: string;
  name: string;
  role: string;
};

export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // JWT expiry checks read the clock; mark this as request-time work under Cache Components.
  await io();
  const session = await verifySession(token);
  if (!session) return null;

  const user = await db.adminUser.findUnique({ where: { id: session.sub } });
  if (!user || !user.isActive || user.tokenVersion !== session.ver) return null;

  return { id: user.id, email: user.email, name: user.name, role: user.role };
});

export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function requireSuperAdmin(): Promise<CurrentAdmin> {
  const admin = await requireAdmin();
  if (admin.role !== "SUPER_ADMIN") redirect("/admin?error=forbidden");
  return admin;
}

export async function createSessionCookie(user: { id: string; role: string; tokenVersion: number }) {
  const token = await signSession({ sub: user.id, role: user.role, ver: user.tokenVersion });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
