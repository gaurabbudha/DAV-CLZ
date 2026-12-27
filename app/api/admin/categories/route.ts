import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";

export async function POST(request: Request) {
  const admin = await requireAdmin("categories");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 40) return NextResponse.json({ error: "Category name must be 2–40 characters." }, { status: 400 });
  const slug = String(body.slug || body.name).toLowerCase().trim().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) return NextResponse.json({ error: "Choose a valid slug." }, { status: 400 });
  const item = await db.category.create({ data: { name: body.name.trim(), slug, icon: typeof body.icon === "string" ? body.icon.slice(0, 8) : "✦", color: /^#[0-9a-f]{6}$/i.test(body.color) ? body.color : "#A78BFA", description: typeof body.description === "string" ? body.description.slice(0, 160) : "", sortOrder: Number.isInteger(body.sortOrder) ? body.sortOrder : 0 } });
  await db.auditLog.create({ data: { adminId: admin.id, action: "category.create", target: item.slug } });
  return NextResponse.json(item, { status: 201 });
}
