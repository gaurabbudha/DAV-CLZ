import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentAdmin, can } from "@/lib/security";
import { AdminSidebar } from "@/components/admin-shell";
import { AdminSettings } from "@/components/admin-settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, "settings")) redirect("/admin");
  const [initial, attachment] = await Promise.all([
    db.siteSetting.findMany(),
    db.publicAnnouncementAttachment.findUnique({ where: { id: "public-announcement" }, select: { fileName: true } }),
  ]);
  return <AdminSidebar admin={admin.email} role={admin.role}>
    <div className="admin-page-heading"><div><span className="admin-eyebrow">HOW THE HALL WORKS</span><h1>Set the tone.</h1><p>Make thoughtful choices for the people who find this place.</p></div></div>
    <AdminSettings initial={initial} announcementPdfName={attachment?.fileName ?? null}/>
  </AdminSidebar>;
}
