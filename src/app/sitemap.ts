import type { MetadataRoute } from "next";
import { equipmentPath } from "@/data/editorial";
import { getDb } from "@/server/db";
import { publicOrigin } from "@/server/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin) return [];

  const db = getDb();
  const where = { isDemo: false, publishedAt: { lte: new Date() } };
  const select = { slug: true, publishedAt: true } as const;
  const [players, rackets, gear, brands, articles] = await Promise.all([
    db.player.findMany({ where, select }),
    db.racket.findMany({ where, select }),
    db.equipmentItem.findMany({ where, select: { ...select, category: true } }),
    db.brand.findMany({ where, select }),
    db.article.findMany({ where, select: { ...select, updatedAt: true } }),
  ]);
  const indexes = ["/", "/methodology"];
  if (players.length) indexes.push("/players");
  if (rackets.length) indexes.push("/rackets", "/compare");
  if (gear.length) indexes.push("/equipment");
  if (brands.length) indexes.push("/brands");
  if (articles.length) indexes.push("/articles");
  return [
    ...indexes.map((path) => ({ url: `${origin}${path}` })),
    ...players.map((item) => ({ url: `${origin}/players/${item.slug}`, lastModified: item.publishedAt ?? undefined })),
    ...rackets.map((item) => ({ url: `${origin}/rackets/${item.slug}`, lastModified: item.publishedAt ?? undefined })),
    ...gear.map((item) => ({ url: `${origin}${equipmentPath(item.category, item.slug)}`, lastModified: item.publishedAt ?? undefined })),
    ...brands.map((item) => ({ url: `${origin}/brands/${item.slug}`, lastModified: item.publishedAt ?? undefined })),
    ...articles.map((item) => ({ url: `${origin}/articles/${item.slug}`, lastModified: item.updatedAt })),
  ];
}
