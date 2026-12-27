import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { canEditContent, canManageContent, canModerateContent, requireAdmin } from "@/lib/security";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("content");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") return NextResponse.json({ error: "Choose an action." }, { status: 400 });
  const current = await db.confession.findFirst({ where: { OR: [{ id }, { publicId: id }] }, include: { category: true } });
  if (!current) return NextResponse.json({ error: "Confession not found." }, { status: 404 });
  const action = body.action;
  const allowed = action === "approve" || action === "reject" ? canModerateContent(admin.role) : action === "edit" ? canEditContent(admin.role) && (admin.role !== "EDITOR" || current.status === "APPROVED") : action === "pin" || action === "feature" ? admin.role !== "MODERATOR" : action === "comments" ? canModerateContent(admin.role) : canManageContent(admin.role);
  if (!allowed) return NextResponse.json({ error: "Your role cannot perform that action on this story." }, { status: 403 });
  const updates: Record<string, unknown> = {};
  if (action === "approve") { updates.status = "APPROVED"; updates.publishedAt = new Date(); updates.deletedAt = null; }
  else if (action === "reject") updates.status = "REJECTED";
  else if (action === "archive") updates.status = "ARCHIVED";
  else if (action === "restore") { updates.deletedAt = null; if (current.status === "ARCHIVED") updates.status = "APPROVED"; }
  else if (action === "delete") { updates.deletedAt = new Date(); updates.deletedById = admin.id; }
  else if (action === "pin") updates.isPinned = !current.isPinned;
  else if (action === "feature") updates.isFeatured = !current.isFeatured;
  else if (action === "comments") updates.commentsEnabled = !current.commentsEnabled;
  else if (action === "edit") {
    if (body.title !== undefined) { if (typeof body.title !== "string" || body.title.length > 100) return NextResponse.json({ error: "Title is too long." }, { status: 400 }); updates.title = body.title.trim() || null; }
    if (body.content !== undefined) { if (typeof body.content !== "string" || body.content.trim().length < 20 || body.content.length > 10000) return NextResponse.json({ error: "Story must be 20–10,000 characters." }, { status: 400 }); updates.content = body.content.trim(); }
    if (body.categoryId !== undefined) { if (!await db.category.findFirst({ where: { id: body.categoryId, isPublished: true } })) return NextResponse.json({ error: "Choose an active category." }, { status: 400 }); updates.categoryId = body.categoryId; }
  } else return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  const confession = await db.$transaction(async (tx) => {
    const saved = await tx.confession.update({ where: { id: current.id }, data: updates });
    await tx.moderationAction.create({ data: { confessionId: current.id, adminId: admin.id, action, note: typeof body.note === "string" ? body.note.slice(0, 500) : null } });
    await tx.auditLog.create({ data: { adminId: admin.id, action: `confession.${action}`, target: current.publicId } });
    if (action === "approve" || action === "reject") await tx.report.updateMany({ where: { confessionId: current.id, isResolved: false }, data: { isResolved: true } });
    return saved;
  });
  return NextResponse.json({ ok: true, status: confession.status, deletedAt: confession.deletedAt });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("content");
  if (!admin || !canManageContent(admin.role)) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await context.params;
  const current = await db.confession.findFirst({ where: { OR: [{ id }, { publicId: id }], deletedAt: { not: null } } });
  if (!current) return NextResponse.json({ error: "Move a confession to trash before permanently deleting it." }, { status: 400 });
  await db.confession.delete({ where: { id: current.id } });
  await db.auditLog.create({ data: { adminId: admin.id, action: "confession.permanent_delete", target: current.publicId } });
  return NextResponse.json({ ok: true });
}
