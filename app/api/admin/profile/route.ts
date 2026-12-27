import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/security";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const USERNAME_PATTERN = /^[a-z0-9._-]{3,24}$/;

function getImageMime(bytes: Uint8Array) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

function profileResponse(admin: { id: string; email: string; username: string | null; role: string; avatarMimeType: string | null; updatedAt: Date }) {
  return {
    id: admin.id,
    email: admin.email,
    username: admin.username,
    role: admin.role,
    avatarUrl: admin.avatarMimeType ? `/api/admin/profile/avatar?v=${admin.updatedAt.getTime()}` : null,
  };
}

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sign in to view your profile." }, { status: 401 });
  return NextResponse.json(profileResponse(admin));
}

export async function PATCH(request: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_AVATAR_BYTES + 32 * 1024) {
    return NextResponse.json({ error: "Profile photos must be 2 MB or smaller." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "That profile update could not be read." }, { status: 400 });
  }

  const rawUsername = form.get("username");
  if (typeof rawUsername !== "string") return NextResponse.json({ error: "Enter a username." }, { status: 400 });
  const username = rawUsername.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) {
    return NextResponse.json({ error: "Use 3–24 letters, numbers, dots, underscores, or hyphens." }, { status: 400 });
  }

  const data: Prisma.AdminUserUpdateInput = { username };
  const removeAvatar = form.get("removeAvatar") === "true";
  const avatar = form.get("avatar");

  if (removeAvatar) {
    data.avatarBytes = null;
    data.avatarMimeType = null;
  } else if (avatar && typeof avatar !== "string" && avatar.size > 0) {
    if (avatar.size > MAX_AVATAR_BYTES) return NextResponse.json({ error: "Profile photos must be 2 MB or smaller." }, { status: 413 });
    const imageBytes = new Uint8Array(await avatar.arrayBuffer());
    const mimeType = getImageMime(imageBytes);
    if (!mimeType) return NextResponse.json({ error: "Choose a PNG, JPEG, or WebP image." }, { status: 415 });
    data.avatarBytes = Buffer.from(imageBytes) as Uint8Array<ArrayBuffer>;
    data.avatarMimeType = mimeType;
  } else if (avatar && typeof avatar === "string") {
    return NextResponse.json({ error: "Choose a valid image file." }, { status: 400 });
  }

  try {
    const updated = await db.adminUser.update({ where: { id: admin.id }, data });
    const details = [username !== admin.username ? "username changed" : null, data.avatarMimeType !== undefined ? (data.avatarMimeType ? "profile photo updated" : "profile photo removed") : null].filter(Boolean).join("; ");
    if (details) await db.auditLog.create({ data: { adminId: admin.id, action: "admin.profile.update", target: admin.email, detail: details } });
    return NextResponse.json(profileResponse(updated));
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That username is already in use. Try another one." }, { status: 409 });
    }
    return NextResponse.json({ error: "Your profile could not be saved. Please try again." }, { status: 500 });
  }
}
