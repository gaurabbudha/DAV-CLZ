import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, LockKeyhole, MessageCircle, Share2 } from "lucide-react";
import { ConfessionCard } from "@/components/confession-card";
import { db } from "@/lib/db";
import { categorySelect } from "@/lib/queries";
import { CommentReport } from "@/components/comment-report";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string }>;
async function post(id: string) { return db.confession.findFirst({ where: { publicId: id, status: "APPROVED", deletedAt: null }, include: { category: { select: categorySelect }, _count: { select: { reactions: true, comments: { where: { status: "APPROVED", deletedAt: null } } } } } }); }
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> { const { id } = await params; const item = await post(id); return item ? { title: item.title || "A story from the hall", description: item.content.slice(0, 150), robots: { index: true, follow: true } } : { title: "Story not found", robots: { index: false, follow: false } }; }
export default async function ConfessionDetailPage({ params }: { params: Params }) {
  const { id } = await params; const item = await post(id); if (!item) notFound();
  const commentsEnabled = item.commentsEnabled && (await db.siteSetting.findUnique({ where: { key: "commentsEnabled" } }))?.value === "true";
  const comments = commentsEnabled ? await db.comment.findMany({ where: { confessionId: item.id, status: "APPROVED", deletedAt: null }, orderBy: { createdAt: "asc" } }) : [];
  return <main className="inner-page detail-page"><Link href="/confessions" className="back-link"><ArrowLeft size={15}/> Back to the hall</Link><article className="detail-story"><div className="detail-meta"><div className="anon-avatar">{item.category.icon}</div><div><strong>{item.nickname || "Someone on college"}</strong><span>{item.publishedAt ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(item.publishedAt) : "Shared with care"}</span></div><Link className="category-pill" style={{ "--pill-color": item.category.color } as React.CSSProperties} href={`/categories?category=${item.category.slug}`}>{item.category.name}</Link></div><span className="eyebrow detail-eyebrow">A STORY SHARED ANONYMOUSLY</span><h1>{item.title || "A little something I needed to say"}</h1><div className="detail-body">{item.content.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div><div className="detail-safety"><LockKeyhole size={15}/><span>Shared anonymously, reviewed with care, and here for the people who understand.</span></div><div className="detail-reactions"><ConfessionCard confession={item}/></div>{commentsEnabled && <section className="comments-enabled" id="conversation"><div className="section-heading"><div><span className="eyebrow"><MessageCircle size={14}/> THE CONVERSATION</span><h2>Leave a kind word.</h2></div></div>{comments.map((comment)=><article className="public-comment" key={comment.id}><span className="comment-mark">♡</span><div><strong>{comment.nickname||"A fellow stranger"}</strong><p>{comment.content}</p><small>{new Intl.DateTimeFormat("en",{dateStyle:"medium"}).format(comment.createdAt)}</small></div><CommentReport confessionId={item.publicId} commentId={comment.id}/></article>)}{comments.length===0&&<p className="comments-empty">No notes here yet. A thoughtful word can start the conversation.</p>}<CommentForm confessionId={item.publicId}/></section>}<Link className="detail-next-link" href="/confessions">There are more stories waiting <ArrowUpRight size={16}/></Link></article></main>;
}

function CommentForm({ confessionId }: { confessionId: string }) { return <form className="comment-form" action={`/api/confessions/${confessionId}/comments`} method="post"><textarea name="content" required minLength={2} maxLength={1000} placeholder="Leave a thoughtful note…"/><input name="nickname" maxLength={30} placeholder="Nickname (optional)"/><button className="button-primary">Send for review <ArrowUpRight size={15}/></button><p>Comments are anonymous and may need moderator approval.</p></form>; }
