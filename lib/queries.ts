import { ConfessionStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const categorySelect = { id: true, name: true, slug: true, icon: true, color: true, description: true, sortOrder: true } as const;

export async function getStats() {
  const since = new Date(); since.setDate(since.getDate() - 7);
  const [confessions, reactions, categories, thisWeek] = await Promise.all([
    db.confession.count({ where: { status: "APPROVED", deletedAt: null } }),
    db.reaction.count({ where: { confession: { status: "APPROVED", deletedAt: null } } }),
    db.category.count({ where: { isPublished: true } }),
    db.confession.count({ where: { status: "APPROVED", publishedAt: { gte: since }, deletedAt: null } }),
  ]);
  return { confessions, reactions, categories, thisWeek };
}

export async function getPublicConfessions(options: { category?: string; search?: string; sort?: string; take?: number; skip?: number; featured?: boolean } = {}) {
  const where: Prisma.ConfessionWhereInput = { status: ConfessionStatus.APPROVED, deletedAt: null, publishedAt: { not: null }, ...(options.featured ? { isFeatured: true } : {}), ...(options.category ? { category: { slug: options.category, isPublished: true } } : {}) };
  if (options.sort === "trending") where.publishedAt = { not: null, gte: new Date(Date.now() - 7 * 86_400_000) };
  if (options.search?.trim()) where.OR = [{ title: { contains: options.search.trim(), mode: "insensitive" } }, { content: { contains: options.search.trim(), mode: "insensitive" } }, { nickname: { contains: options.search.trim(), mode: "insensitive" } }];
  const orderBy: Prisma.ConfessionOrderByWithRelationInput[] = options.sort === "trending" ? [{ reactions: { _count: "desc" } }, { publishedAt: "desc" }] : options.sort === "liked" ? [{ reactions: { _count: "desc" } }, { publishedAt: "desc" }] : [{ isPinned: "desc" }, { publishedAt: "desc" }];
  return db.confession.findMany({ where, include: { category: { select: categorySelect }, _count: { select: { reactions: true, comments: { where: { status: "APPROVED", deletedAt: null } } } } }, orderBy, take: options.take ?? 12, skip: options.skip ?? 0 });
}

export type PublicConfession = Awaited<ReturnType<typeof getPublicConfessions>>[number];

export async function getReactionCounts(confessionId: string) {
  const groups = await db.reaction.groupBy({ by: ["type"], where: { confessionId }, _count: { _all: true } });
  return Object.fromEntries(groups.map((group) => [group.type, group._count._all]));
}
