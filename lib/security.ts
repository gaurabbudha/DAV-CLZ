import { createHash, createHmac, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import type { AdminRole } from "@prisma/client";

const VISITOR_COOKIE = "dw_visitor";
const SESSION_COOKIE = "dw_admin";
const secret = () => {
  const configured = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!configured || configured.length < 32)) throw new Error("SESSION_SECRET must contain at least 32 characters in production.");
  return configured ?? "development-only-change-this-secret";
};

export function digest(value: string) { return createHmac("sha256", secret()).update(value).digest("hex"); }
export function randomToken() { return randomBytes(32).toString("base64url"); }
export function sha(value: string) { return createHash("sha256").update(value).digest("hex"); }

export async function visitorHash() {
  const jar = await cookies();
  let token = jar.get(VISITOR_COOKIE)?.value;
  if (!token) {
    token = randomToken();
    jar.set(VISITOR_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  return digest(token);
}

export async function requestFingerprint() {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return digest(`${ip}:${h.get("user-agent") ?? "unknown"}`);
}

export async function currentAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.adminSession.findUnique({ where: { tokenHash: digest(token) }, include: { admin: true } });
  if (!session || session.expiresAt < new Date() || !session.admin.isActive) return null;
  return session.admin;
}

export async function createAdminSession(adminId: string) {
  const token = randomToken();
  await db.adminSession.create({ data: { tokenHash: digest(token), adminId, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 12) } });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 12 });
}

export async function clearAdminSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete(SESSION_COOKIE);
}

const permissions: Record<AdminRole, string[]> = {
  SUPER_ADMIN: ["content", "categories", "reports", "comments", "analytics", "settings", "admins", "security"],
  ADMIN: ["content", "categories", "reports", "comments", "analytics"],
  MODERATOR: ["content", "reports", "comments"],
  EDITOR: ["content", "analytics"],
};

export function can(role: AdminRole, permission: string) { return permissions[role].includes(permission); }

export function canModerateContent(role: AdminRole) { return role === "SUPER_ADMIN" || role === "ADMIN" || role === "MODERATOR"; }
export function canEditContent(role: AdminRole) { return role === "SUPER_ADMIN" || role === "ADMIN" || role === "EDITOR"; }
export function canManageContent(role: AdminRole) { return role === "SUPER_ADMIN" || role === "ADMIN"; }

export async function requireAdmin(permission?: string) {
  const admin = await currentAdmin();
  if (!admin || (permission && !can(admin.role, permission))) return null;
  return admin;
}
