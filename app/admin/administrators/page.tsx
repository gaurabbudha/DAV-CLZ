import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/security";
import { AdminSidebar } from "@/components/admin-shell";
import { AdminAdministrators } from "@/components/admin-administrators";
export const dynamic="force-dynamic";
export default async function AdministratorsPage(){const admin=await currentAdmin();if(!admin)redirect("/admin/login");if(admin.role!=="SUPER_ADMIN")redirect("/admin");const users=await db.adminUser.findMany({orderBy:{createdAt:"asc"},select:{id:true,email:true,role:true,isActive:true,createdAt:true}});return <AdminSidebar admin={admin.email} role={admin.role}><div className="admin-page-heading"><div><span className="admin-eyebrow"><Users size={12}/> TEAM / ADMINISTRATORS</span><h1>Share the care.</h1><p>Give trusted college moderators the access they need.</p></div></div><AdminAdministrators initial={users}/></AdminSidebar>;}
