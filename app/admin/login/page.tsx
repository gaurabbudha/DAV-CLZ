import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/security";
import { LockKeyhole, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false, follow: false } };
type Params = Promise<{ error?: string }>;
export default async function AdminLogin({ searchParams }: { searchParams: Params }) { if (await currentAdmin()) redirect("/admin"); const { error } = await searchParams; return <main className="admin-login-page"><Link className="admin-login-brand" href="/" aria-label="DavWallah_ Confessions Hall home"><BrandLogo variant="admin" caption="MODERATION HALL"/></Link><section className="admin-login-card"><div className="login-icon"><LockKeyhole size={20}/></div><span className="admin-eyebrow">A QUIETER KIND OF RESPONSIBILITY</span><h1>Welcome<br/>back, human.</h1><p>Sign in to care for the hall.</p>{error && <div className="admin-login-error">{error === "slow-down" ? "Too many attempts. Wait 15 minutes before trying again." : "That sign-in didn’t work. Check your details and try again."}</div>}<form action="/api/admin/login" method="post"><label>Email address<input autoComplete="username" name="email" type="email" required/></label><label>Password<input autoComplete="current-password" name="password" type="password" required/></label><button className="admin-button-primary">Sign in <Sparkles size={14}/></button></form><span className="login-security"><LockKeyhole size={13}/> Your session is private and expires after 12 hours.</span></section><Link className="login-home-link" href="/">← Return to the public hall</Link></main>; }
