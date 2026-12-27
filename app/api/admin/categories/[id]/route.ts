import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("categories");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const current = await db.category.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) { if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 40) return NextResponse.json({ error: "Category name must be 2–40 characters." }, { status: 400 }); updates.name = body.name.trim(); }
  if (body.slug !== undefined) updates.slug = String(body.slug).toLowerCase().trim().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  for (const key of ["icon", "description"] as const) if (body[key] !== undefined) updates[key] = String(body[key]).slice(0, key === "icon" ? 8 : 160);
  if (body.color !== undefined && /^#[0-9a-f]{6}$/i.test(body.color)) updates.color = body.color;
  if (body.isPublished !== undefined) updates.isPublished = Boolean(body.isPublished);
  if (body.sortOrder !== undefined && Number.isInteger(body.sortOrder)) updates.sortOrder = body.sortOrder;
  const item = await db.category.update({ where: { id }, data: updates });
  await db.auditLog.create({ data: { adminId: admin.id, action: "category.update", target: item.slug } });
  return NextResponse.json(item);
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("categories");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const { id } = await params;
  const category = await db.category.findUnique({ where: { id }, include: { _count: { select: { confessions: true } } } });
  if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
  if (category._count.confessions > 0) return NextResponse.json({ error: "This category has stories. Disable it or move those stories before deleting." }, { status: 409 });
  await db.category.delete({ where: { id } });
  await db.auditLog.create({ data: { adminId: admin.id, action: "category.delete", target: category.slug } });
  return NextResponse.json({ ok: true });
}
