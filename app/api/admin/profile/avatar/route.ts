import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/security";

const allowedMimeTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return new NextResponse(null, { status: 401 });
  const profile = await db.adminUser.findUnique({ where: { id: admin.id }, select: { avatarBytes: true, avatarMimeType: true } });
  if (!profile?.avatarBytes || !profile.avatarMimeType || !allowedMimeTypes.has(profile.avatarMimeType)) return new NextResponse(null, { status: 404 });
  return new NextResponse(Buffer.from(profile.avatarBytes), {
    headers: {
      "Content-Type": profile.avatarMimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
