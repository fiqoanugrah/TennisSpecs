import "server-only";
import { cache } from "react";
import { z } from "zod";
import type { ClaimStatusValue, SearchCatalog } from "@/data/catalog";
import { equipmentPath } from "@/data/editorial";
import type { SetupClaim, Source, ClaimEvidence } from "@/generated/prisma/client";
import { getDb } from "./db";
import { publicOrigin } from "./seo";

const slugSchema = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const sourceUrlSchema = z.httpUrl();

const newestPublished = [{ publishedAt: "desc" }, { id: "desc" }] as const;
const newestSetup = [{ publishedAt: "desc" }, { version: "desc" }] as const;
const contentOrder = [{ position: "asc" }, { id: "asc" }] as const;

const playerSearchFields = { slug: true, name: true, country: true, tour: true, isDemo: true } as const;
const racketSearchFields = { slug: true, name: true, brand: true, isDemo: true } as const;

const statusMap: Record<SetupClaim["status"], ClaimStatusValue> = {
  VERIFIED: "verified",
  REPORTED: "reported",
  ESTIMATED: "estimated",
  UNKNOWN: "unknown",
};

type ClaimWithEvidence = SetupClaim & { evidence: (ClaimEvidence & { source: Source })[] };

function mapClaim(claim: ClaimWithEvidence) {
  return {
    id: claim.id,
    label: claim.label,
    value: claim.value,
    status: statusMap[claim.status],
    note: claim.note,
    sources: claim.evidence.map(({ source, observedAt }) => ({
      id: source.id,
      label: source.label,
      url: sourceUrlSchema.safeParse(source.url).data,
      observedAt,
    })),
  };
}

function groupClaims(claims: ClaimWithEvidence[]) {
  const groups = Map.groupBy(claims, (claim) => claim.key);

  return Array.from(groups, ([key, records]) => {
    const preferred = records.find((record) => record.isPrimary) ?? records[0];
    const distinctValues = new Set(records.flatMap((record) => record.value === null ? [] : [record.value]));
    return {
      key,
      ...mapClaim(preferred),
      alternatives: records.filter(({ id }) => id !== preferred.id).map(mapClaim),
      hasConflict: distinctValues.size > 1,
    };
  });
}

export async function getHomepage() {
  const db = getDb();
  const publishedAt = { lte: new Date() };
  const visibility = publicOrigin() ? { isDemo: false } : {};
  return db.homepageRevision.findFirst({
    where: { publishedAt, ...(publicOrigin() ? { id: { not: "phase-3-demo-homepage" } } : {}) },
    orderBy: [...newestPublished],
    include: {
      hero: true,
      featuredPlayers: {
        where: { player: { publishedAt, ...visibility } },
        orderBy: { position: "asc" },
        include: { player: { include: { portrait: true } } },
      },
      featuredRackets: {
        where: { racket: { publishedAt, ...visibility } },
        orderBy: { position: "asc" },
        include: { racket: { include: { image: true, specs: { orderBy: [...contentOrder], take: 2 } } } },
      },
    },
  });
}

export async function getSearchCatalog(): Promise<SearchCatalog> {
  const db = getDb();
  const realOnly = Boolean(publicOrigin());
  const where = { publishedAt: { lte: new Date() }, ...(realOnly ? { isDemo: false } : {}) };
  const orderBy = [{ name: "asc" }, { slug: "asc" }] as const;
  const [players, rackets, equipment, brands, articles] = await Promise.all([
    db.player.findMany({ where, orderBy: [...orderBy], select: playerSearchFields }),
    db.racket.findMany({ where, orderBy: [...orderBy], select: racketSearchFields }),
    db.equipmentItem.findMany({ where, orderBy: [...orderBy], select: { slug: true, name: true, category: true, isDemo: true, brand: { select: { name: true, isDemo: true, publishedAt: true } } } }),
    db.brand.findMany({ where, orderBy: [...orderBy], select: { slug: true, name: true, isDemo: true } }),
    db.article.findMany({ where, orderBy: [{ publishedAt: "desc" }, { slug: "asc" }], select: { slug: true, title: true, summary: true, isDemo: true } }),
  ]);
  const categoryName = { STRING: "Senar", SHOE: "Sepatu", GRIP: "Grip", ACCESSORY: "Aksesori" } as const;
  return {
    players, rackets,
    equipment: equipment.map(({ slug, name, category, brand, isDemo }) => ({
      name, detail: [categoryName[category], brand?.publishedAt && brand.publishedAt <= where.publishedAt.lte && !(realOnly && brand.isDemo) ? brand.name : null].filter(Boolean).join(" · "), href: equipmentPath(category, slug), isDemo,
    })),
    brands: brands.map(({ slug, name, isDemo }) => ({ name, detail: "Merek", href: `/brands/${slug}`, isDemo })),
    articles: articles.map(({ slug, title, summary, isDemo }) => ({ name: title, detail: summary, href: `/articles/${slug}`, isDemo })),
  };
}

export const getPublishedPlayer = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;

  const now = new Date();
  const publishedAt = { lte: now };
  const realOnly = Boolean(publicOrigin());
  const visibility = realOnly ? { isDemo: false } : {};
  const player = await getDb().player.findFirst({
    where: { slug, publishedAt, ...visibility },
    include: {
      portrait: true,
      setups: {
        where: { publishedAt },
        orderBy: [...newestSetup],
        include: {
          racket: { select: { ...racketSearchFields, publishedAt: true } },
          claims: {
            orderBy: [...contentOrder],
            include: { evidence: { orderBy: { sourceId: "asc" }, include: { source: true } } },
          },
        },
      },
    },
  });
  if (!player) return null;

  const { setups, ...details } = player;
  const [setup, ...history] = setups;
  const summarizedSetup = (entry: (typeof setups)[number]) => ({
    id: entry.id,
    version: entry.version,
    observedAt: entry.observedAt,
    publishedAt: entry.publishedAt,
    claims: groupClaims(entry.claims),
    racket: entry.racket?.publishedAt && entry.racket.publishedAt <= now && !(realOnly && entry.racket.isDemo) ? entry.racket : null,
  });
  const current = setup ? summarizedSetup(setup) : null;
  return {
    ...details,
    claims: current?.claims ?? [],
    observedAt: current?.observedAt,
    racket: current?.racket ?? null,
    setupVersion: current?.version,
    historicalSetups: history.map(summarizedSetup),
  };
});

export const getPublishedRacket = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) return null;

  const db = getDb();
  const publishedAt = { lte: new Date() };
  const visibility = publicOrigin() ? { isDemo: false } : {};
  const racket = await db.racket.findFirst({
    where: { slug, publishedAt, ...visibility },
    include: { image: true, specs: { orderBy: [...contentOrder] } },
  });
  if (!racket) return null;

  const players = await db.player.findMany({
    where: { publishedAt, ...visibility, setups: { some: { racketId: racket.id, publishedAt } } },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    select: {
      ...playerSearchFields,
      setups: { where: { publishedAt }, orderBy: [...newestSetup], take: 1, select: { racketId: true } },
    },
  });
  return {
    ...racket,
    players: players.filter(({ setups }) => setups[0]?.racketId === racket.id),
  };
});
