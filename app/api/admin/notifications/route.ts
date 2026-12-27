import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
export async function PATCH(request: Request) { const admin = await requireAdmin(); if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 }); const body = await request.json().catch(() => null); if (body?.action === "all-read") await db.notification.updateMany({ where: { isRead: false }, data: { isRead: true } }); else if (body?.id && body?.action === "read") await db.notification.update({ where: { id: String(body.id) }, data: { isRead: true } }); else return NextResponse.json({ error: "Choose a notification action." }, { status: 400 }); return NextResponse.json({ ok: true }); }
