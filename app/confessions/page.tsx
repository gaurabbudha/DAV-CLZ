import type { Metadata } from "next";
import Link from "next/link";
import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { AutoSubmitSelect } from "@/components/auto-submit-select";
import { ConfessionCard } from "@/components/confession-card";
import { db } from "@/lib/db";
import { getPublicConfessions } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "The Confession Hall", description: "Anonymous stories from around college, shared with care." };
type SearchParams = Promise<{ q?: string; sort?: string; category?: string; page?: string }>;

export default async function ConfessionsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const categorySlug = params.category === "campus-life" ? "college-life" : params.category;
  const [posts, categories, count] = await Promise.all([
    getPublicConfessions({ search: params.q, sort: params.sort, category: categorySlug, take: 12, skip: (page - 1) * 12 }),
    db.category.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, icon: true } }),
    db.confession.count({ where: { status: "APPROVED", deletedAt: null, publishedAt: { not: null }, ...(params.q ? { OR: [{ title: { contains: params.q, mode: "insensitive" } }, { content: { contains: params.q, mode: "insensitive" } }] } : {}), ...(categorySlug ? { category: { slug: categorySlug, isPublished: true } } : {}) } }),
  ]);
  const query = new URLSearchParams(); if (params.q) query.set("q", params.q); if (categorySlug) query.set("category", categorySlug); if (params.sort) query.set("sort", params.sort);
  return <main className="inner-page feed-page"><div className="feed-intro"><span className="eyebrow"><Sparkles size={13}/> THE CONFESSION HALL</span><h1>Stories from<br/><span>around here.</span></h1><p>A little honesty, from people you might already know.</p><span className="feed-count"><i/>{count} stories, shared anonymously</span></div><form className="feed-toolbar" action="/confessions"><div className="search-box"><Search size={17}/><input name="q" defaultValue={params.q} placeholder="Search the hall…"/><input type="hidden" name="category" value={categorySlug ?? ""}/></div><label className="sort-select"><SlidersHorizontal size={15}/><AutoSubmitSelect name="sort" defaultValue={params.sort ?? "latest"} options={[{ value: "latest", label: "Latest first" }, { value: "trending", label: "Trending" }, { value: "liked", label: "Most loved" }]}/></label><button className="feed-search-submit">Search</button></form><div className="feed-category-filter"><Link className={!params.category ? "selected" : ""} href={`/confessions${params.q ? `?q=${encodeURIComponent(params.q)}` : ""}`}>All stories</Link>{categories.map((category) => <Link key={category.id} className={categorySlug === category.slug ? "selected" : ""} href={`/confessions?category=${category.slug}`}>{category.icon} {category.name}</Link>)}</div>{posts.length ? <div className="card-grid feed-grid">{posts.map((post, index) => <ConfessionCard key={post.id} confession={post} compact index={index}/>)}</div> : <div className="empty-stories feed-empty"><span>☾</span><div><h3>No stories found in this little corner.</h3><p>Try another search, or leave a note of your own.</p></div><Link className="button-outline" href="/submit">Share a confession</Link></div>}<div className="pagination">{page > 1 && <Link href={`/confessions?${query.toString()}&page=${page - 1}`}>← Newer stories</Link>}<span>Page {page} · {count} stories</span>{page * 12 < count && <Link href={`/confessions?${query.toString()}&page=${page + 1}`}>Older stories →</Link>}</div></main>;
}
