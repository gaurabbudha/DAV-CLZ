import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell, Check, ArrowUpRight } from "lucide-react";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/security";
import { AdminSidebar } from "@/components/admin-shell";
import { MarkAllRead } from "@/components/admin-notifications";
export const dynamic="force-dynamic";
export default async function NotificationsPage(){const admin=await currentAdmin();if(!admin)redirect("/admin/login");const notices=await db.notification.findMany({orderBy:{createdAt:"desc"},take:100});return <AdminSidebar admin={admin.email} role={admin.role}><div className="admin-page-heading"><div><span className="admin-eyebrow"><Bell size={12}/> YOUR TEAM INBOX</span><h1>Notes for the moderators.</h1><p>New submissions, reports, comments, and account changes.</p></div><MarkAllRead/></div><div className="admin-panel notifications-list">{notices.map((notice)=><Link href={notice.href??"/admin"} className={`notification-row ${notice.isRead?"read":"unread"}`} key={notice.id}><span className={`notification-type-icon ${notice.type}`}>{notice.type==="report"?"⚑":notice.type==="comment"?"♡":notice.type==="security"?"◈":"✳"}</span><span className="notification-copy"><strong>{notice.message}</strong><small>{new Intl.DateTimeFormat("en",{dateStyle:"medium",timeStyle:"short"}).format(notice.createdAt)}</small></span>{!notice.isRead&&<span className="notification-new">NEW</span>}<ArrowUpRight size={14}/></Link>)}{notices.length===0&&<div className="admin-blank-slate"><span>✳</span><h2>No notifications just yet.</h2><p>We’ll keep the team updated as new activity arrives.</p></div>}</div></AdminSidebar>;}
