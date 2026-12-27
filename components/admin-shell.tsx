"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Bell, BookOpenCheck, Camera, ChevronDown, FileText, FolderOpen, Gauge, LogOut, Menu, MessageSquare, Settings, Shield, Trash2, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

const items = [
  ["Overview", "/admin", Gauge, ""],
  ["Confessions", "/admin/confessions", FileText, "content"],
  ["Pending queue", "/admin/confessions?status=PENDING", BookOpenCheck, "content"],
  ["Approved posts", "/admin/confessions?status=APPROVED", FileText, "content"],
  ["Rejected posts", "/admin/confessions?status=REJECTED", FileText, "content"],
  ["Reported posts", "/admin/reports", Shield, "reports"],
  ["Categories", "/admin/categories", FolderOpen, "categories"],
  ["Comments", "/admin/comments", MessageSquare, "comments"],
  ["Notifications", "/admin/notifications", Bell, ""],
  ["My profile", "/admin/profile", Camera, ""],
  ["Administrators", "/admin/administrators", Users, "admins"],
  ["Analytics", "/admin/analytics", BarChart3, "analytics"],
  ["Website settings", "/admin/settings", Settings, "settings"],
  ["Security", "/admin/security", Shield, "security"],
  ["Activity logs", "/admin/activity", Activity, ""],
  ["Trash", "/admin/confessions?status=TRASH", Trash2, "content"],
] as const;

type SidebarProfile = { username: string | null; avatarUrl: string | null };

function AdminAvatar({ email, avatarUrl, className }: { email: string; avatarUrl: string | null; className: string }) {
  if (avatarUrl) return <img className={className} src={avatarUrl} alt="" />;
  return <span className={className}>{email.slice(0, 1).toUpperCase()}</span>;
}

export function AdminSidebar({ admin, role, children }: { admin: string; role: string; children: React.ReactNode }) {
  const path = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<SidebarProfile | null>(null);

  useEffect(() => {
    let active = true;
    const syncProfile = (event: Event) => {
      const detail = (event as CustomEvent<SidebarProfile>).detail;
      if (detail) setProfile(detail);
    };
    fetch("/api/admin/profile", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (active && result) setProfile({ username: result.username, avatarUrl: result.avatarUrl }); })
      .catch(() => undefined);
    window.addEventListener("admin-profile-updated", syncProfile);
    return () => { active = false; window.removeEventListener("admin-profile-updated", syncProfile); };
  }, []);

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${mobileOpen ? "open" : ""}`}>
        <Link href="/admin" className="admin-brand" aria-label="DavWallah_ Confessions Hall admin"><BrandLogo variant="admin" caption="MODERATION HALL"/></Link>
        <div className="admin-workspace"><span className="workspace-mark">D</span><span><b>DavWallah_</b><small>College community</small></span><ChevronDown size={13}/></div>
        <div className="admin-side-label">WORKSPACE</div>
        <nav className="admin-nav">
          {items.map(([label, href, Icon, permission]) => {
            const permissionAllowed = !permission || role === "SUPER_ADMIN" || (role === "ADMIN" && !["admins", "settings", "security"].includes(permission)) || (role === "MODERATOR" && ["content", "reports", "comments"].includes(permission)) || (role === "EDITOR" && ["content", "analytics"].includes(permission));
            const roleAllowed = !(role === "EDITOR" && ["Pending queue", "Rejected posts", "Reported posts", "Trash"].includes(label)) && !(role === "MODERATOR" && label === "Trash");
            if (!permissionAllowed || !roleAllowed) return null;
            const target = href.split("?")[0];
            const active = target === "/admin" ? path === target : path === target;
            return <Link key={label} onClick={() => setMobileOpen(false)} className={active ? "active" : ""} href={href}><Icon size={15}/><span>{label}</span>{label === "Pending queue" && <i className="side-alert"/>}</Link>;
          })}
        </nav>
        <div className="admin-side-bottom">
          <Link href="/admin/profile" className="admin-user-badge" onClick={() => setMobileOpen(false)}>
            <AdminAvatar email={admin} avatarUrl={profile?.avatarUrl ?? null} className="admin-side-avatar" />
            <div><b>{profile?.username || admin.split("@")[0]}</b><small>{role.replaceAll("_", " ")}</small></div>
          </Link>
          <form action="/api/admin/logout" method="post"><button className="admin-logout"><LogOut size={15}/> Sign out</button></form>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <button className="admin-mobile-trigger" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle admin menu">{mobileOpen ? <X size={18}/> : <Menu size={18}/>}</button>
          <div className="admin-breadcrumb"><span>DavWallah_</span><b>/</b><strong>{path.split("/").filter(Boolean).slice(1).join(" / ") || "Overview"}</strong></div>
          <div className="admin-top-actions"><span className="admin-env"><i/> LIVE WORKSPACE</span><Link href="/admin/notifications" className="admin-top-icon" aria-label="Notifications"><Bell size={16}/></Link><Link href="/admin/profile" aria-label="Your profile"><AdminAvatar email={admin} avatarUrl={profile?.avatarUrl ?? null} className="admin-top-avatar"/></Link></div>
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
