import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { confessionSchema } from "@/lib/validation";
import { digest, visitorHash } from "@/lib/security";
import { headers } from "next/headers";
import { isIP } from "node:net";

function getClientIp(headerList: Pick<Headers, "get">) {
  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;
  return headerList.get("x-forwarded-for")?.split(",").map((value) => value.trim()).find((value) => isIP(value)) ?? null;
}

function boundedNumber(value: string | undefined, minimum: number, maximum: number) {
  if (!value?.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= minimum && number <= maximum ? number : null;
}

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("ids")?.split(",").filter(Boolean).slice(0, 50) ?? [];
  if (ids.some((id) => id.length > 40)) return NextResponse.json({ error: "Invalid story IDs." }, { status: 400 });
  const items = ids.length ? await db.confession.findMany({ where: { publicId: { in: ids }, status: "APPROVED", deletedAt: null }, include: { category: { select: { id: true, name: true, slug: true, icon: true, color: true, description: true, sortOrder: true } }, _count: { select: { reactions: true, comments: { where: { status: "APPROVED", deletedAt: null } } } } } }) : [];
  const order = new Map(ids.map((id, index) => [id, index]));
  items.sort((a, b) => (order.get(a.publicId) ?? 0) - (order.get(b.publicId) ?? 0));
  return NextResponse.json({ items }, { headers: { "Cache-Control": "private, no-store" } });
}

async function verifyTurnstile(token: string | undefined) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, cache: "no-store" });
    return Boolean((await response.json()).success);
  } catch { return false; }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return NextResponse.json({ error: "Submission could not be accepted." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ error: "This submission is too large." }, { status: 413 });
  const form = await request.formData();
  const raw = Object.fromEntries(form.entries());
  const parsed = confessionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check your story and try again." }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ error: "Submission could not be accepted." }, { status: 400 });
  if (!await verifyTurnstile(parsed.data.turnstileToken)) return NextResponse.json({ error: "Please complete the security check and try again." }, { status: 400 });
  const settings = await db.siteSetting.findMany({ where: { key: { in: ["submissionsEnabled", "minConfessionLength", "maxConfessionLength", "submissionCooldownMinutes"] } } });
  const setting = Object.fromEntries(settings.map((item) => [item.key, item.value]));
  if (setting.submissionsEnabled === "false") return NextResponse.json({ error: "Submissions are taking a short pause. Please try again later." }, { status: 503 });
  const minimum = Math.min(1000, Math.max(20, Number(setting.minConfessionLength) || 20));
  const maximum = Math.min(10000, Math.max(minimum, Number(setting.maxConfessionLength) || 4000));
  if (parsed.data.content.trim().length < minimum || parsed.data.content.trim().length > maximum) return NextResponse.json({ error: `Your story should be between ${minimum} and ${maximum} characters.` }, { status: 400 });

  const category = await db.category.findFirst({ where: { id: parsed.data.categoryId, isPublished: true } });
  if (!category) return NextResponse.json({ error: "That category is no longer available." }, { status: 400 });
  const visitor = await visitorHash();
  const now = Date.now();
  const dayAgo = new Date(now - 86_400_000);
  const cooldownMinutes = Math.min(1440, Math.max(5, Number(setting.submissionCooldownMinutes) || 20));
  const cooldownAgo = new Date(now - cooldownMinutes * 60_000);
  const recent = await db.submissionMetadata.findMany({ where: { visitorHash: visitor, createdAt: { gte: dayAgo } }, select: { contentHash: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 4 });
  if (recent.some((item) => item.createdAt > cooldownAgo)) return NextResponse.json({ error: `Give your story a little space. You can submit again in ${cooldownMinutes} minutes.` }, { status: 429 });
  if (recent.length >= 3) return NextResponse.json({ error: "You’ve reached today’s submission limit. Try again tomorrow." }, { status: 429 });
  const content = parsed.data.content.trim();
  const contentHash = digest(content.toLocaleLowerCase().replace(/\s+/g, " "));
  if (recent.some((item) => item.contentHash === contentHash)) return NextResponse.json({ error: "That story looks like one you already sent today." }, { status: 409 });

  const shareLocation = parsed.data.shareLocation === "on";
  const latitude = shareLocation ? boundedNumber(parsed.data.locationLatitude, -90, 90) : null;
  const longitude = shareLocation ? boundedNumber(parsed.data.locationLongitude, -180, 180) : null;
  const accuracy = shareLocation ? boundedNumber(parsed.data.locationAccuracyMeters, 0, 100_000) : null;
  if (shareLocation && (latitude === null || longitude === null)) return NextResponse.json({ error: "The location snapshot could not be read. Try again or send without location." }, { status: 400 });
  const ipAddress = getClientIp(request.headers);
  const receivedAt = new Date();

  const reference = `DW-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  const result = await db.$transaction(async (tx) => {
    const confession = await tx.confession.create({ data: { title: parsed.data.title || null, content, nickname: parsed.data.nickname || null, categoryId: category.id, status: "PENDING" } });
    await tx.submissionMetadata.create({ data: { confessionId: confession.id, visitorHash: visitor, contentHash, referenceHash: digest(reference), ipAddress, ipConsentAt: receivedAt, locationLatitude: latitude, locationLongitude: longitude, locationAccuracyMeters: accuracy, locationSharedAt: shareLocation ? receivedAt : null } });
    await tx.notification.create({ data: { type: "submission", message: "A new confession is waiting for review.", href: `/admin/confessions?status=PENDING&id=${confession.id}` } });
    return confession;
  });
  return NextResponse.json({ ok: true, reference, id: result.publicId, locationShared: shareLocation }, { status: 201 });
}
