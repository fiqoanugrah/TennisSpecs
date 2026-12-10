export type PlayerSearchItem = Readonly<{ slug: string; name: string; country: string; tour: string; isDemo: boolean }>;
export type RacketSearchItem = Readonly<{ slug: string; name: string; brand: string; isDemo: boolean }>;
export type OtherSearchItem = Readonly<{ name: string; detail: string; href: string; isDemo: boolean }>;

export type SearchCatalog = Readonly<{
  players: readonly PlayerSearchItem[];
  rackets: readonly RacketSearchItem[];
  equipment: readonly OtherSearchItem[];
  brands: readonly OtherSearchItem[];
  articles: readonly OtherSearchItem[];
}>;

export type ClaimStatusValue = "verified" | "reported" | "estimated" | "unknown";

export const playerPath = (slug: string) => `/players/${slug}`;
export const racketPath = (slug: string) => `/rackets/${slug}`;
export const isUploadedImage = (path: string) => path.startsWith("/media/");

export function findCatalogMatches(catalog: SearchCatalog, query: string) {
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  const normalized = normalize(query);
  if (!normalized) return [];
  const terms = normalized.split(/\s+/);
  const groups = [
    { title: "Pemain", items: catalog.players.map(({ slug, name, country, tour, isDemo }) => ({ name, detail: `${country} · ${tour}`, href: playerPath(slug), isDemo })) },
    { title: "Raket", items: catalog.rackets.map(({ slug, name, brand, isDemo }) => ({ name, detail: brand, href: racketPath(slug), isDemo })) },
    { title: "Perlengkapan", items: catalog.equipment },
    { title: "Merek", items: catalog.brands },
    { title: "Artikel", items: catalog.articles },
  ];
  return groups.map(({ title, items }) => ({
    title,
    items: items.filter((item) => {
      const haystack = normalize(`${item.name} ${item.detail}`);
      return terms.every((term) => haystack.includes(term));
    }),
  })).filter(({ items }) => items.length > 0);
}
