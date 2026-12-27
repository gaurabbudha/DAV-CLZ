import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";
import { ConfessionCard } from "@/components/confession-card";
import { db } from "@/lib/db";
import { getPublicConfessions } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find your corner", description: "Browse the college confession hall by category." };
type Params = Promise<{ category?: string }>;
export default async function CategoriesPage({ searchParams }: { searchParams: Params }) {
  const { category: slug } = await searchParams;
  const categorySlug = slug === "campus-life" ? "college-life" : slug;
  const [categories, selected, posts] = await Promise.all([
    db.category.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { confessions: { where: { status: "APPROVED", deletedAt: null } } } } } }),
    categorySlug ? db.category.findFirst({ where: { slug: categorySlug, isPublished: true } }) : Promise.resolve(null),
    categorySlug ? getPublicConfessions({ category: categorySlug, take: 9 }) : Promise.resolve([]),
  ]);
  return <main className="inner-page category-page"><div className="page-kicker"><span className="eyebrow"><Compass size={14}/> FIND YOUR CORNER</span><h1>Every feeling<br/><span>has a place.</span></h1><p>Pick a thread and see where it takes you.</p></div>{selected ? <section className="category-detail"><div className="category-detail-heading" style={{ "--category-color": selected.color } as React.CSSProperties}><span>{selected.icon}</span><div><h2>{selected.name}</h2><p>{selected.description}</p></div><Link href="/categories">All categories <ArrowUpRight size={14}/></Link></div>{posts.length ? <div className="card-grid">{posts.map((post, index) => <ConfessionCard key={post.id} confession={post} compact index={index}/>)}</div> : <div className="empty-stories"><span>{selected.icon}</span><div><h3>This corner is still quiet.</h3><p>Maybe you’ll be the first to leave a note here.</p></div><Link className="button-outline" href="/submit">Share in {selected.name}</Link></div>}</section> : <div className="category-discovery">{categories.map((category, index) => <Link className="category-discovery-card" key={category.id} href={`/categories?category=${category.slug}`} style={{ "--category-color": category.color, "--tile-index": index } as React.CSSProperties}><span className="discovery-glow"/><span className="discovery-icon">{category.icon}</span><span className="discovery-index">0{index + 1}</span><h2>{category.name}</h2><p>{category.description}</p><div className="discovery-bottom"><span>{category._count.confessions} {category._count.confessions === 1 ? "story" : "stories"}</span><ArrowUpRight size={17}/></div></Link>)}</div>}</main>;
}
