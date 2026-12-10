import "server-only";
import {
  alphabeticalSort,
  comparisonChoices,
  getMeasurement,
  headSizeOptions,
  matchesHeadSize,
  matchesPlayerSection,
  matchesText,
  matchesWeight,
  optionValue,
  queryValue,
  racketMetrics,
  racketSort,
  searchKey,
  weightOptions,
  type CatalogQuery,
  type PlayerSection,
} from "@/data/directory";
import { getDb } from "./db";
import { publicOrigin } from "./seo";

const collator = new Intl.Collator("id-ID", { numeric: true, sensitivity: "base" });
const compareNames = (a: { name: string; slug: string }, b: { name: string; slug: string }) =>
  collator.compare(a.name, b.name) || collator.compare(a.slug, b.slug);
const newestFirst = (a: { publishedAt: Date | null }, b: { publishedAt: Date | null }) =>
  (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
const assetSelection = { path: true, alt: true } as const;

function choices(values: (string | undefined | null)[]) {
  const options = new Map<string, string>();
  for (const value of values) {
    const key = value ? searchKey(value) : "";
    if (value && key && !options.has(key)) options.set(key, value);
  }
  return Array.from(options.values()).sort(collator.compare);
}

export async function getPlayerDirectory(section: PlayerSection, query: CatalogQuery) {
  const now = new Date();
  const publishedAt = { lte: now };
  const includeSimulations = !publicOrigin();
  const publishedPlayers = await getDb().player.findMany({
    where: { publishedAt, ...(includeSimulations ? {} : { isDemo: false }) },
    orderBy: [{ name: "asc" }, { slug: "asc" }],
    select: {
      slug: true, name: true, country: true, tour: true, isDemo: true, publishedAt: true,
      portrait: { select: assetSelection },
      setups: {
        where: { publishedAt },
        orderBy: [{ publishedAt: "desc" }, { version: "desc" }],
        take: 1,
        select: { racket: { select: { slug: true, name: true, brand: true, publishedAt: true, isDemo: true } } },
      },
    },
  });
  const eligiblePlayers = publishedPlayers.filter((player) => matchesPlayerSection(section, player)).map((player) => {
    const { setups, ...identity } = player;
    const racket = setups[0]?.racket;
    const visibleRacket = racket?.publishedAt && racket.publishedAt <= now && (includeSimulations || !racket.isDemo);
    return { ...identity, racket: visibleRacket ? racket : null };
  });

  const countries = choices(eligiblePlayers.map(({ country }) => country));
  const tours = choices(eligiblePlayers.map(({ tour }) => tour));
  const brands = choices(eligiblePlayers.map(({ racket }) => racket?.brand));
  const selected = {
    q: queryValue(query, "q", 100),
    country: optionValue(query, "country", countries),
    tour: optionValue(query, "tour", tours),
    brand: optionValue(query, "brand", brands),
    sort: optionValue(query, "sort", alphabeticalSort.map(({ value }) => value)) || "name",
  };
  const players = eligiblePlayers.filter((player) => (
    (!selected.country || searchKey(player.country) === searchKey(selected.country)) &&
    (!selected.tour || searchKey(player.tour) === searchKey(selected.tour)) &&
    (!selected.brand || searchKey(player.racket?.brand ?? "") === searchKey(selected.brand)) &&
    matchesText(selected.q, player.name, player.country, player.tour, player.racket?.brand, player.racket?.name)
  )).sort((a, b) => (selected.sort === "recent" ? newestFirst(a, b) : 0) || compareNames(a, b));

  return { players, countries, tours, brands, selected };
}

async function listPublishedRackets() {
  return getDb().racket.findMany({
    where: { publishedAt: { lte: new Date() }, ...(publicOrigin() ? { isDemo: false } : {}) },
    select: {
      slug: true, name: true, brand: true, isDemo: true, publishedAt: true,
      image: { select: assetSelection },
      specs: {
        where: { key: { in: racketMetrics.map(({ key }) => key) } },
        select: { key: true, numericValue: true, unit: true, value: true },
      },
    },
  });
}

export async function getRacketDirectory(query: CatalogQuery) {
  const published = await listPublishedRackets();
  const brands = choices(published.map(({ brand }) => brand));
  const selected = {
    q: queryValue(query, "q", 100),
    brand: optionValue(query, "brand", brands),
    weight: optionValue(query, "weight", weightOptions.map(({ value }) => value)),
    headSize: optionValue(query, "head", headSizeOptions.map(({ value }) => value)),
    sort: optionValue(query, "sort", racketSort.map(({ value }) => value)) || "name",
  };

  const rackets = published.map((racket) => ({
    ...racket,
    weight: getMeasurement(racket.specs, "weight-unstrung", "g"),
    headSize: getMeasurement(racket.specs, "head-size", "in2"),
  })).filter((racket) => (
    (!selected.brand || searchKey(racket.brand) === searchKey(selected.brand)) &&
    matchesWeight(racket.weight, selected.weight) && matchesHeadSize(racket.headSize, selected.headSize) &&
    matchesText(selected.q, racket.brand, racket.name)
  )).sort((a, b) => {
    if (selected.sort === "recent") return newestFirst(a, b) || compareNames(a, b);
    if (selected.sort === "weight-low" || selected.sort === "weight-high") {
      if (a.weight === null || b.weight === null) return Number(a.weight === null) - Number(b.weight === null) || compareNames(a, b);
      return (selected.sort === "weight-low" ? a.weight - b.weight : b.weight - a.weight) || compareNames(a, b);
    }
    return compareNames(a, b);
  });

  return { rackets, brands, selected };
}

export async function getRacketComparison(query: CatalogQuery) {
  const published = (await listPublishedRackets()).sort(compareNames);
  const selection = comparisonChoices(query);
  const bySlug = new Map(published.map((racket) => [racket.slug, racket]));
  const selected = [...new Set(selection.map(({ slug }) => slug))].filter(Boolean);
  const rackets = selected.flatMap((slug) => {
    const racket = bySlug.get(slug);
    return racket ? [racket] : [];
  });

  return {
    availableRackets: published.map(({ slug, name, brand, isDemo }) => ({ slug, name, brand, isDemo })),
    fields: selection.map(({ field, slug }) => ({ field, slug: bySlug.has(slug) ? slug : "" })),
    rackets,
    hasDuplicates: selection.filter(({ slug }) => slug).length > selected.length,
    hasUnavailable: selected.some((slug) => !bySlug.has(slug)),
  };
}
