import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("reports"); if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await params; const body = await request.json().catch(() => null);
  const report = await db.report.findUnique({ where: { id } }); if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  if (body?.action === "dismiss") await db.report.update({ where: { id }, data: { isResolved: true } });
  else if (body?.action === "hide") await db.$transaction([db.report.update({ where: { id }, data: { isResolved: true } }), db.confession.update({ where: { id: report.confessionId }, data: { status: "REJECTED" } }), db.moderationAction.create({ data: { confessionId: report.confessionId, adminId: admin.id, action: "report.hide", note: report.reason } })]);
  else if (body?.action === "restore") await db.$transaction([db.confession.update({ where: { id: report.confessionId }, data: { status: "APPROVED", publishedAt: new Date(), deletedAt: null } }), db.report.updateMany({ where: { confessionId: report.confessionId }, data: { isResolved: true } }), db.moderationAction.create({ data: { confessionId: report.confessionId, adminId: admin.id, action: "report.restore", note: "Restored after report review" } })]);
  else return NextResponse.json({ error: "Choose dismiss, hide, or restore." }, { status: 400 });
  await db.auditLog.create({ data: { adminId: admin.id, action: `report.${body.action}`, target: id } });
  return NextResponse.json({ ok: true });
}
