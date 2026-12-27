import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("comments"); if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await params; const body = await request.json().catch(() => null);
  const map: Record<string, string> = { approve: "APPROVED", reject: "REJECTED" };
  if (!body || !["approve", "reject", "delete", "restore"].includes(body.action)) return NextResponse.json({ error: "Choose an action." }, { status: 400 });
  const comment = await db.comment.findUnique({ where: { id } }); if (!comment) return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  await db.comment.update({ where: { id }, data: body.action === "delete" ? { deletedAt: new Date() } : body.action === "restore" ? { deletedAt: null, status: "APPROVED" } : { status: map[body.action] as "APPROVED" | "REJECTED" } });
  await db.auditLog.create({ data: { adminId: admin.id, action: `comment.${body.action}`, target: id } });
  return NextResponse.json({ ok: true });
}
