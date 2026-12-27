import type { Metadata } from "next";
import "./globals.css";
import "./more.css";
import "./celebration.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PublicSiteMessage } from "@/components/public-site-message";
import { NewYearFireworks } from "@/components/new-year-fireworks";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? process.env.URL ?? "http://localhost:3000"),
  title: { default: "DavWallah_ Confessions Hall — Your College. Your Stories. Your Secrets.", template: "%s — DavWallah_ Confessions Hall" },
  description: "A thoughtful, anonymous place for the stories that make college life what it is.",
  openGraph: { title: "DavWallah_ Confessions Hall", description: "Your college. Your stories. Your secrets.", type: "website" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><NewYearFireworks/><SiteHeader /><PublicSiteMessage />{children}<SiteFooter /></body></html>;
}
