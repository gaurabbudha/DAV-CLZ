import { redirect } from "next/navigation";
import { Camera } from "lucide-react";
import { AdminSidebar } from "@/components/admin-shell";
import { AdminProfileForm } from "@/components/admin-profile-form";
import { currentAdmin } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  const avatarUrl = admin.avatarMimeType ? `/api/admin/profile/avatar?v=${admin.updatedAt.getTime()}` : null;
  return <AdminSidebar admin={admin.email} role={admin.role}>
    <div className="admin-page-heading"><div><span className="admin-eyebrow"><Camera size={12}/> YOUR ADMIN ACCOUNT</span><h1>Make yourself at home.</h1><p>Update the name and photo other people on the admin team see.</p></div></div>
    <AdminProfileForm username={admin.username} avatarUrl={avatarUrl}/>
  </AdminSidebar>;
}
