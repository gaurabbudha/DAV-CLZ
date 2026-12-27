import { NextResponse } from "next/server";
import { ReactionType } from "@prisma/client";
import { db } from "@/lib/db";
import { visitorHash } from "@/lib/security";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || !Object.values(ReactionType).includes(body.type)) return NextResponse.json({ error: "Choose a valid reaction." }, { status: 400 });
  const confession = await db.confession.findFirst({ where: { publicId: id, status: "APPROVED", deletedAt: null }, select: { id: true } });
  if (!confession) return NextResponse.json({ error: "Story not found." }, { status: 404 });
  const visitor = await visitorHash();
  const existing = await db.reaction.findUnique({ where: { confessionId_visitorHash: { confessionId: confession.id, visitorHash: visitor } } });
  let type: ReactionType | null;
  if (existing && existing.type === body.type) { await db.reaction.delete({ where: { id: existing.id } }); type = null; }
  else { await db.reaction.upsert({ where: { confessionId_visitorHash: { confessionId: confession.id, visitorHash: visitor } }, create: { confessionId: confession.id, visitorHash: visitor, type: body.type }, update: { type: body.type } }); type = body.type; }
  const count = await db.reaction.count({ where: { confessionId: confession.id } });
  return NextResponse.json({ type, count });
}
