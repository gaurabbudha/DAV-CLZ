import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
const allowed = ["commentsEnabled", "commentsModeration", "submissionsEnabled", "siteName", "collegeName", "tagline", "maintenanceMode", "publicAnnouncement", "maxConfessionLength", "minConfessionLength", "submissionCooldownMinutes", "reportThreshold", "keywordFlags"];
export async function PATCH(request: Request) {
  const admin = await requireAdmin("settings"); if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const body = await request.json().catch(() => null); if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  const entries = Object.entries(body as Record<string, unknown>); if (!entries.length || entries.some(([key, value]) => !allowed.includes(key) || typeof value !== "string" || value.length > 2000)) return NextResponse.json({ error: "One or more settings are invalid." }, { status: 400 });
  await db.$transaction(entries.map(([key, value]) => db.siteSetting.upsert({ where: { key }, create: { key, value: value as string }, update: { value: value as string } })));
  await db.auditLog.create({ data: { adminId: admin.id, action: "settings.update", detail: entries.map(([key]) => key).join(", ") } });
  return NextResponse.json({ ok: true });
}
