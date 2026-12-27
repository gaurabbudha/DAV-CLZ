"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  const path = usePathname();
  const [details, setDetails] = useState({ tagline: "Your college. Your stories. Your secrets.", collegeName: "" });
  useEffect(() => { fetch("/api/site/public").then((response) => response.ok ? response.json() : null).then((data) => { if (data) setDetails({ tagline: String(data.tagline ?? details.tagline), collegeName: String(data.collegeName ?? "") }); }).catch(() => {}); }, []);
  if (path.startsWith("/admin")) return null;
  return <footer className="site-footer"><div className="footer-main"><div><Link className="brand footer-brand" href="/" aria-label="DavWallah_ Confessions Hall home"><BrandLogo variant="footer"/></Link><p>{details.tagline}</p>{details.collegeName&&<span className="footer-college-name">{details.collegeName}</span>}</div><div className="footer-links"><Link href="/confessions">The hall</Link><Link href="/categories">Categories</Link><Link href="/saved">Saved stories</Link><Link href="/about">Our promise</Link><Link href="/submit">Leave a note <ArrowUpRight size={14}/></Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} DavWallah_ Confessions Hall</span><span>Made with care for the college community <Heart size={13}/></span><Link href="/admin/login">Admin</Link></div></footer>;
}
