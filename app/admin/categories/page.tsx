import { redirect } from "next/navigation";
import { ArrowUpRight, FolderOpen } from "lucide-react";
import { db } from "@/lib/db";
import { currentAdmin, can } from "@/lib/security";
import { AdminSidebar } from "@/components/admin-shell";
import { AdminCategories } from "@/components/admin-categories";
export const dynamic = "force-dynamic";
export default async function AdminCategoriesPage() { const admin = await currentAdmin(); if (!admin) redirect("/admin/login"); if (!can(admin.role, "categories")) redirect("/admin"); const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { confessions: { where: { deletedAt: null } } } } } }); const initial = categories.map((item) => ({ id: item.id, name: item.name, slug: item.slug, icon: item.icon, color: item.color, description: item.description, isPublished: item.isPublished, sortOrder: item.sortOrder, count: item._count.confessions })); return <AdminSidebar admin={admin.email} role={admin.role}><div className="admin-page-heading"><div><span className="admin-eyebrow"><FolderOpen size={12}/> COMMUNITY MAP / CATEGORIES</span><h1>Every story needs a corner.</h1><p>Shape how people find each other on the hall.</p></div><span className="admin-heading-count">{categories.length} categories <ArrowUpRight size={14}/></span></div><AdminCategories initial={initial}/></AdminSidebar>; }
