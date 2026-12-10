import "server-only";
import { cache } from "react";
import { validEditorialSlug, type EquipmentCategoryValue } from "@/data/editorial";
import { getDb } from "./db";
import { publicOrigin } from "./seo";

const photo = { path: true, alt: true } as const;
const realContent = () => publicOrigin() ? { isDemo: false } : {};
const itemInclude = { image: { select: photo }, brand: { select: { name: true, slug: true, publishedAt: true, isDemo: true } } } as const;

export function listPublicArticles(limit = 60) {
  return getDb().article.findMany({
    where: { publishedAt: { lte: new Date() }, ...realContent() },
    orderBy: [{ publishedAt: "desc" }, { slug: "asc" }],
    select: { slug: true, title: true, summary: true, publishedAt: true, isDemo: true, cover: { select: photo } },
    take: limit,
  });
}

export const getPublicArticle = cache(async (slug: string) => {
  if (!validEditorialSlug(slug)) return null;
  const db = getDb();
  const publishedAt = { lte: new Date() };
  const where = { publishedAt, ...realContent() };
  const article = await db.article.findFirst({
    where: { slug, ...where },
    include: { cover: { select: photo } },
  });
  if (!article) return null;

  const [player, racket, item] = await Promise.all([
    article.relatedPlayerSlug ? db.player.findFirst({ where: { slug: article.relatedPlayerSlug, ...where }, select: { name: true, slug: true } }) : null,
    article.relatedRacketSlug ? db.racket.findFirst({ where: { slug: article.relatedRacketSlug, ...where }, select: { name: true, slug: true } }) : null,
    article.relatedEquipmentSlug ? db.equipmentItem.findFirst({ where: { slug: article.relatedEquipmentSlug, ...where }, select: { name: true, slug: true, category: true } }) : null,
  ]);
  return { ...article, player, racket, item };
});

export function listPublicEquipment({ category, q, brand }: { category?: EquipmentCategoryValue; q?: string; brand?: string } = {}) {
  const publishedAt = { lte: new Date() };
  const where = { publishedAt, ...realContent() };
  return getDb().equipmentItem.findMany({
    where: {
      ...where,
      category,
      brand: brand ? { slug: brand, ...where } : undefined,
      OR: q ? [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { brand: { name: { contains: q, mode: "insensitive" }, ...where } },
      ] : undefined,
    },
    include: itemInclude,
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    take: 72,
  });
}

export const getPublicEquipment = cache(async (category: EquipmentCategoryValue, slug: string) => {
  if (!validEditorialSlug(slug)) return null;
  return getDb().equipmentItem.findFirst({
    where: { slug, category, publishedAt: { lte: new Date() }, ...realContent() },
    include: itemInclude,
  });
});

export function listPublicBrands() {
  return getDb().brand.findMany({
    where: { publishedAt: { lte: new Date() }, ...realContent() },
    select: { name: true, slug: true, description: true, isDemo: true },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    take: 72,
  });
}

export const getPublicBrand = cache(async (slug: string) => {
  if (!validEditorialSlug(slug)) return null;
  const db = getDb();
  const publishedAt = { lte: new Date() };
  const where = { publishedAt, ...realContent() };
  const brand = await db.brand.findFirst({
    where: { slug, ...where },
    include: { items: { where, include: itemInclude, orderBy: { name: "asc" }, take: 72 } },
  });
  if (!brand) return null;
  // Racket predates Brand and uses the maker's display name.
  const rackets = await db.racket.findMany({
    where: { brand: { equals: brand.name, mode: "insensitive" }, ...where },
    orderBy: { name: "asc" },
    select: { name: true, slug: true, isDemo: true },
    take: 72,
  });
  return { ...brand, rackets };
});
