import { NextResponse } from "next/server";
import { ReportReason } from "@prisma/client";
import { db } from "@/lib/db";
import { visitorHash } from "@/lib/security";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || !Object.values(ReportReason).includes(body.reason) || (body.details && String(body.details).length > 300)) return NextResponse.json({ error: "Choose a valid reason." }, { status: 400 });
  const confession = await db.confession.findFirst({ where: { publicId: id, status: "APPROVED", deletedAt: null }, select: { id: true } });
  if (!confession) return NextResponse.json({ error: "Story not found." }, { status: 404 });
  try {
    await db.report.create({ data: { confessionId: confession.id, visitorHash: await visitorHash(), reason: body.reason, details: body.details ? String(body.details).trim() : null } });
    await db.notification.create({ data: { type: "report", message: "A confession has been reported for review.", href: `/admin/confessions?status=REPORTED&id=${confession.id}` } });
  } catch { return NextResponse.json({ error: "This story has already been reported from this browser." }, { status: 409 }); }
  return NextResponse.json({ ok: true }, { status: 201 });
}
