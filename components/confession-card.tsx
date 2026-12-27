"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, Flame, Heart, MessageCircle, MoreHorizontal, Share2 } from "lucide-react";
import type { PublicConfession } from "@/lib/queries";

const reactions = [{ type: "LOVE", emoji: "❤️" }, { type: "FUNNY", emoji: "😂" }, { type: "EMOTIONAL", emoji: "😭" }, { type: "FIRE", emoji: "🔥" }, { type: "INTERESTING", emoji: "👀" }, { type: "SUPPORT", emoji: "💜" }];
const dateLabel = (date: Date | null) => date ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(date)) : "Just now";

export function ConfessionCard({ confession, compact = false, index = 0 }: { confession: PublicConfession; compact?: boolean; index?: number }) {
  const [reaction, setReaction] = useState<string | null>(null);
  const [reactCount, setReactCount] = useState(confession._count.reactions);
  const [notice, setNotice] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => { try { const savedIds = JSON.parse(localStorage.getItem("dw-bookmarks") ?? "[]") as string[]; setSaved(savedIds.includes(confession.publicId)); } catch { setSaved(false); } }, [confession.publicId]);
  const words = confession.content.split(/\s+/);
  const preview = compact && words.length > 42 ? `${words.slice(0, 42).join(" ")}…` : confession.content;
  async function react(type: string) {
    try {
      const response = await fetch(`/api/confessions/${confession.publicId}/reactions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type }) });
      if (!response.ok) throw new Error();
      const result = await response.json();
      setReaction(result.type ?? null); setReactCount(result.count ?? reactCount);
    } catch { setNotice("That reaction could not be saved. Try again in a moment."); }
  }
  async function share() {
    const url = `${location.origin}/confessions/${confession.publicId}`;
    try { await navigator.clipboard.writeText(url); setNotice("Link copied. Pass the story along."); }
    catch { setNotice(url); }
    window.setTimeout(() => setNotice(""), 3200);
  }
  function bookmark() {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem("dw-bookmarks") ?? "[]") as string[]; } catch { ids = []; }
    const next = saved ? ids.filter((item) => item !== confession.publicId) : [...new Set([...ids, confession.publicId])];
    localStorage.setItem("dw-bookmarks", JSON.stringify(next)); window.dispatchEvent(new Event("dw-bookmarks")); setSaved(!saved); setNotice(saved ? "Removed from this device’s bookmarks." : "Saved to this device’s bookmarks.");
    window.setTimeout(() => setNotice(""), 3200);
  }
  return <article className={`confession-card ${confession.isFeatured ? "featured-card" : ""}`} style={{ "--card-index": index } as React.CSSProperties}>
    <div className="card-topline"><div className="anon-avatar" aria-hidden="true">{confession.category.icon}</div><div className="post-byline"><span>{confession.nickname || "Someone on college"}</span><span>{dateLabel(confession.publishedAt)} <b>·</b> anonymous</span></div><Link href={`/categories?category=${confession.category.slug}`} className="category-pill" style={{ "--pill-color": confession.category.color } as React.CSSProperties}>{confession.category.name}</Link></div>
    {confession.isPinned && <div className="pinned-label"><Flame size={12}/> Pinned by the community</div>}
    <Link className="card-title-link" href={`/confessions/${confession.publicId}`}><h3>{confession.title || "A little something I needed to say"}</h3></Link>
    <p className="card-copy">{preview}</p>
    <div className="card-footer"><div className="reactions-row">{reactions.map((item) => <button key={item.type} className={`reaction-button ${reaction === item.type ? "selected" : ""}`} aria-label={`React ${item.type.toLowerCase()}`} aria-pressed={reaction === item.type} onClick={() => react(item.type)}>{item.emoji}</button>)}<span className="reaction-total">{reactCount}</span></div><div className="card-actions"><Link href={`/confessions/${confession.publicId}`} className="card-action" aria-label={`${confession._count.comments} comments`}><MessageCircle size={16}/><span>{confession._count.comments}</span></Link><button className="card-action" onClick={share} aria-label="Share confession"><Share2 size={16}/></button><button className="card-action report-trigger" onClick={() => setReportOpen(!reportOpen)} aria-label="Report confession"><MoreHorizontal size={18}/></button><button className={`card-action bookmark-button ${saved ? "is-saved" : ""}`} onClick={bookmark} aria-label={saved ? "Remove bookmark" : "Bookmark confession"} aria-pressed={saved}><Bookmark size={16}/></button></div></div>
    {notice && <div className="card-notice">{notice}</div>}
    {reportOpen && <ReportForm confessionId={confession.publicId} onClose={() => setReportOpen(false)}/>}
    {compact && words.length > 42 && <Link className="read-more" href={`/confessions/${confession.publicId}`}>Read the whole story <ArrowUpRight size={13}/></Link>}
  </article>;
}

function ReportForm({ confessionId, onClose }: { confessionId: string; onClose: () => void }) {
  const [message, setMessage] = useState("");
  async function submit(formData: FormData) {
    const response = await fetch(`/api/confessions/${confessionId}/report`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: formData.get("reason"), details: formData.get("details") }) });
    setMessage(response.ok ? "Thanks. Your report has been sent to the moderation team." : "We could not send this report. You may already have reported it.");
  }
  return <div className="report-panel"><button className="panel-close" onClick={onClose}>Close</button>{message ? <p>{message}</p> : <form action={submit}><strong>Tell the moderators what feels off.</strong><select name="reason" aria-label="Report reason">{["BULLYING", "HARASSMENT", "PERSONAL_INFORMATION", "THREATS", "HATE_SPEECH", "SPAM", "INAPPROPRIATE", "OTHER"].map((reason) => <option key={reason} value={reason}>{reason.replaceAll("_", " ").toLowerCase()}</option>)}</select><textarea name="details" maxLength={300} placeholder="A little more context (optional)"/><button className="small-primary">Send report</button></form>}</div>;
}
