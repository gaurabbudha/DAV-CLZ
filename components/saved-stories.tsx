"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ArrowUpRight } from "lucide-react";
import { ConfessionCard } from "@/components/confession-card";
import type { PublicConfession } from "@/lib/queries";
type Story = Omit<PublicConfession, "publishedAt"> & { publishedAt: string | null };
export function SavedStories() {
  const [stories, setStories] = useState<Story[]>([]); const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const load = async () => { let ids: string[] = []; try { ids = JSON.parse(localStorage.getItem("dw-bookmarks") ?? "[]") as string[]; } catch { ids = []; } if (ids.length) { const response = await fetch(`/api/confessions?ids=${encodeURIComponent(ids.join(","))}`, { cache: "no-store" }); if (response.ok) { const body = await response.json(); setStories(body.items as Story[]); } } else setStories([]); setLoaded(true); };
    void load(); window.addEventListener("storage", load); window.addEventListener("dw-bookmarks", load); return () => { window.removeEventListener("storage", load); window.removeEventListener("dw-bookmarks", load); };
  }, []);
  if (!loaded) return <div className="saved-loading">Finding your little collection…</div>;
  return <>{stories.length ? <div className="card-grid">{stories.map((item, index) => <ConfessionCard key={item.id} confession={item as unknown as PublicConfession} compact index={index}/>)}</div> : <div className="empty-stories"><span>♡</span><div><h3>No saved stories here yet.</h3><p>Bookmark a confession to keep it on this device.</p></div><Link className="button-outline" href="/confessions">Visit the hall <ArrowUpRight size={14}/></Link></div>}<p className="saved-privacy"><Bookmark size={13}/> This collection stays in this browser and is not tied to your identity.</p></>;
}
