import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { visitorHash } from "@/lib/security";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return NextResponse.json({ error: "Comment could not be accepted." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 4_000) return NextResponse.json({ error: "Comment is too large." }, { status: 413 });
  const form = await request.formData();
  const content = String(form.get("content") ?? "").trim();
  const nickname = String(form.get("nickname") ?? "").trim();
  if (content.length < 2 || content.length > 1000 || nickname.length > 30) return NextResponse.redirect(new URL(`/confessions/${id}?comment=invalid#conversation`, request.url), 303);
  const setting = await db.siteSetting.findUnique({ where: { key: "commentsEnabled" } });
  const confession = await db.confession.findFirst({ where: { publicId: id, status: "APPROVED", deletedAt: null, commentsEnabled: true } });
  if (setting?.value !== "true" || !confession) return NextResponse.redirect(new URL(`/confessions/${id}`, request.url), 303);
  const visitor = await visitorHash();
  const since = new Date(Date.now() - 60 * 60_000);
  const recent = await db.comment.count({ where: { visitorHash: visitor, createdAt: { gte: since } } });
  if (recent >= 5) return NextResponse.redirect(new URL(`/confessions/${id}?comment=cooldown#conversation`, request.url), 303);
  const autoApprove = (await db.siteSetting.findUnique({ where: { key: "commentsModeration" } }))?.value === "false";
  await db.$transaction(async (tx) => {
    await tx.comment.create({ data: { confessionId: confession.id, content, nickname: nickname || null, visitorHash: visitor, status: autoApprove ? "APPROVED" : "PENDING" } });
    await tx.notification.create({ data: { type: "comment", message: "A new comment is waiting for review.", href: "/admin/comments" } });
  });
  return NextResponse.redirect(new URL(`/confessions/${id}?comment=received#conversation`, request.url), 303);
}
