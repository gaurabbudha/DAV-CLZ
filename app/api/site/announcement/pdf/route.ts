import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const ATTACHMENT_ID = "public-announcement";

export async function GET() {
  const attachment = await db.publicAnnouncementAttachment.findUnique({ where: { id: ATTACHMENT_ID } });
  if (!attachment) return new NextResponse("Announcement PDF not found.", { status: 404 });
  const fileName = attachment.fileName.replace(/[\r\n\0"\\]/g, "_");
  const asciiName = fileName.replace(/[^\x20-\x7E]/g, "_");
  const encodedName = encodeURIComponent(fileName).replace(/['()]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
  return new NextResponse(Buffer.from(attachment.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
