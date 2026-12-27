import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  const keys = ["publicAnnouncement", "maintenanceMode", "siteName", "collegeName", "tagline"];
  const [rows, attachment] = await Promise.all([
    db.siteSetting.findMany({ where: { key: { in: keys } } }),
    db.publicAnnouncementAttachment.findUnique({ where: { id: "public-announcement" }, select: { fileName: true } }),
  ]);
  const values = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return NextResponse.json({
    announcement: values.publicAnnouncement ?? "",
    announcementPdf: attachment ? { fileName: attachment.fileName, url: "/api/site/announcement/pdf" } : null,
    maintenance: values.maintenanceMode === "true",
    siteName: values.siteName ?? "DavWallah_ Confessions Hall",
    collegeName: values.collegeName ?? "",
    tagline: values.tagline ?? "Your College. Your Stories. Your Secrets.",
  }, { headers: { "Cache-Control": "no-store" } });
}
