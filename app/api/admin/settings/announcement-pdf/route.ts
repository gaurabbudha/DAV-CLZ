import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/security";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const ATTACHMENT_ID = "public-announcement";

export async function POST(request: Request) {
  const admin = await requireAdmin("settings");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_PDF_BYTES + 32 * 1024) return NextResponse.json({ error: "PDFs must be 10 MB or smaller." }, { status: 413 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The PDF upload could not be read." }, { status: 400 });
  }
  const file = form.get("file");
  if (!file || typeof file === "string" || file.size === 0) return NextResponse.json({ error: "Choose a PDF to attach." }, { status: 400 });
  if (file.size > MAX_PDF_BYTES) return NextResponse.json({ error: "PDFs must be 10 MB or smaller." }, { status: 413 });
  if (!file.name.toLowerCase().endsWith(".pdf")) return NextResponse.json({ error: "Choose a file with a .pdf extension." }, { status: 415 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = new TextDecoder().decode(bytes.subarray(0, 5));
  if (signature !== "%PDF-") return NextResponse.json({ error: "That file does not appear to be a valid PDF." }, { status: 415 });

  const fileName = file.name.replace(/[\r\n\0]/g, "").replace(/[\\/]/g, "_").trim().slice(0, 160) || "announcement.pdf";
  await db.publicAnnouncementAttachment.upsert({
    where: { id: ATTACHMENT_ID },
    create: { id: ATTACHMENT_ID, fileName, bytes: Buffer.from(bytes) },
    update: { fileName, bytes: Buffer.from(bytes) },
  });
  await db.auditLog.create({ data: { adminId: admin.id, action: "announcement.pdf.attach", target: fileName } });
  return NextResponse.json({ fileName });
}

export async function DELETE() {
  const admin = await requireAdmin("settings");
  if (!admin) return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  const deleted = await db.publicAnnouncementAttachment.deleteMany({ where: { id: ATTACHMENT_ID } });
  if (deleted.count) await db.auditLog.create({ data: { adminId: admin.id, action: "announcement.pdf.remove" } });
  return NextResponse.json({ ok: true });
}
