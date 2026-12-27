"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, Moon, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const links = [{ href: "/", label: "Home" }, { href: "/confessions", label: "Confessions" }, { href: "/categories", label: "Categories" }, { href: "/confessions?sort=trending", label: "Trending" }, { href: "/about", label: "About" }];

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [light, setLight] = useState(false);
  const [brand, setBrand] = useState("CONFESSIONS HALL");
  useEffect(() => {
    fetch("/api/site/public", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!data?.siteName) return;
      const name = String(data.siteName).replace(/^davwallah_?\s*/i, "").trim().toUpperCase();
      setBrand(/\bHALL\b/.test(name) ? name : `${name} HALL`);
    }).catch(() => undefined);
  }, []);
  if (path.startsWith("/admin")) return null;
  return <header className="site-header"><div className="nav-wrap">
    <Link className="brand" href="/" aria-label="DavWallah_ Confessions Hall home"><BrandLogo caption={brand}/></Link>
    <nav className="desktop-nav" aria-label="Main navigation">{links.map((item) => <Link key={item.label} className={path === item.href.split("?")[0] ? "active" : ""} href={item.href}>{item.label}</Link>)}</nav>
    <div className="nav-actions"><button className="icon-button theme-button" aria-label="Toggle color theme" onClick={() => { setLight(!light); document.documentElement.classList.toggle("light", !light); }}><Moon size={17}/></button><Link href="/submit" className="nav-cta">Share a secret <ArrowUpRight size={16}/></Link><button className="icon-button mobile-menu-button" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X size={20}/> : <Menu size={20}/>}</button></div>
  </div>{open && <nav className="mobile-nav">{links.map((item) => <Link key={item.label} onClick={() => setOpen(false)} href={item.href}>{item.label}</Link>)}<Link className="mobile-submit" onClick={() => setOpen(false)} href="/submit">Share a secret <ArrowUpRight size={16}/></Link></nav>}</header>;
}
