import { NextResponse } from "next/server";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { createAdminSession, digest } from "@/lib/security";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return NextResponse.redirect(new URL("/admin/login?error=invalid", request.url), 303);
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const headerList = await headers();
  const address = headerList.get("x-real-ip") ?? headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = digest(`${email}:${address}`);
  const now = Date.now();
  const windowStart = new Date(now - 15 * 60_000);
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(now - 24 * 60 * 60_000) } } });
  const attempts = await db.loginAttempt.count({ where: { identifierHash: key, createdAt: { gte: windowStart } } });
  if (attempts >= 8) return NextResponse.redirect(new URL("/admin/login?error=slow-down", request.url), 303);
  const admin = await db.adminUser.findUnique({ where: { email } });
  const valid = admin?.isActive ? await bcrypt.compare(password, admin.passwordHash) : false;
  if (!valid || !admin) {
    await db.loginAttempt.create({ data: { identifierHash: key } });
    return NextResponse.redirect(new URL("/admin/login?error=invalid", request.url), 303);
  }
  await db.loginAttempt.deleteMany({ where: { identifierHash: key } });
  await createAdminSession(admin.id);
  await db.auditLog.create({ data: { adminId: admin.id, action: "admin.login", target: admin.email } });
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
