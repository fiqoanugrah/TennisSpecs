export type CatalogQuery = Record<string, string | string[] | undefined>;

export const playerSections = {
  all: { name: "Semua", path: "/players", title: "Direktori pemain" },
  atp: { name: "ATP", path: "/players/atp", title: "Pemain ATP" },
  wta: { name: "WTA", path: "/players/wta", title: "Pemain WTA" },
  indonesia: { name: "Indonesia", path: "/players/indonesia", title: "Pemain Indonesia" },
} as const;

export type PlayerSection = keyof typeof playerSections;

export const alphabeticalSort = [
  { value: "name", label: "Nama A–Z" },
  { value: "recent", label: "Baru terbit" },
] as const;

export const racketSort = [
  ...alphabeticalSort,
  { value: "weight-low", label: "Teringan" },
  { value: "weight-high", label: "Terberat" },
] as const;

export const weightOptions = [
  { value: "light", label: "Di bawah 295 g" },
  { value: "medium", label: "295–305 g" },
  { value: "heavy", label: "Di atas 305 g" },
] as const;

export const headSizeOptions = [
  { value: "small", label: "Sampai 98 in²" },
  { value: "medium", label: "Di atas 98, sampai 102 in²" },
  { value: "large", label: "Di atas 102 in²" },
] as const;

export type RetailSpec = {
  key: string;
  unit: string | null;
  numericValue: number | { toNumber(): number } | null;
  value: string;
};

export const racketMetrics = [
  { key: "weight-unstrung", label: "Berat tanpa senar", unit: "g", displayUnit: "g" },
  { key: "head-size", label: "Ukuran kepala", unit: "in2", displayUnit: "in²" },
  { key: "balance-unstrung", label: "Balance tanpa senar", unit: "mm", displayUnit: "mm" },
  { key: "swingweight", label: "Swingweight", unit: "kgcm2", displayUnit: "kg·cm²" },
  { key: "stiffness", label: "Kekakuan rangka", unit: "ra", displayUnit: "RA" },
  { key: "string-pattern", label: "Pola senar", unit: null, displayUnit: null },
  { key: "length", label: "Panjang", unit: "in", displayUnit: "in" },
  { key: "beam", label: "Lebar rangka", unit: "mm", displayUnit: "mm" },
  { key: "price", label: "Harga referensi", unit: "idr", displayUnit: "Rp" },
] as const;

export type RacketMetric = typeof racketMetrics[number];

export function queryValue(query: CatalogQuery, key: string, max = 120) {
  const value = query[key];
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function searchKey(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("id-ID").trim();
}

export function matchesText(query: string, ...fields: (string | null | undefined)[]) {
  const text = searchKey(fields.filter(Boolean).join(" "));
  return searchKey(query).split(/\s+/u).every((part) => text.includes(part));
}

export function matchesPlayerSection(section: PlayerSection, player: { country: string; tour: string }) {
  if (section === "all") return true;
  if (section === "indonesia") return ["indonesia", "ina", "id"].includes(searchKey(player.country));
  return searchKey(player.tour).split(/[^a-z0-9]+/u).includes(section);
}

export function optionValue(query: CatalogQuery, key: string, options: readonly string[]) {
  const raw = searchKey(queryValue(query, key));
  return options.find((value) => searchKey(value) === raw) ?? "";
}

export function getMeasurement(specs: readonly RetailSpec[], key: string, unit: string) {
  const spec = specs.find((entry) => entry.key === key && entry.unit === unit);
  const value = spec?.numericValue;
  const number = typeof value === "object" && value !== null ? value.toNumber() : value;
  return typeof number === "number" && Number.isFinite(number) && number > 0 ? number : null;
}

const numbers = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });
const prices = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function comparisonValue(specs: readonly RetailSpec[], metric: RacketMetric) {
  if (metric.unit === null) {
    const spec = specs.find((entry) => entry.key === metric.key && entry.unit === null);
    const pattern = spec?.value.match(/^(\d{1,2})\s*[x×]\s*(\d{1,2})$/iu);
    return pattern ? `${pattern[1]} × ${pattern[2]}` : null;
  }

  const value = getMeasurement(specs, metric.key, metric.unit);
  if (value === null) return null;
  return metric.unit === "idr" ? prices.format(value) : `${numbers.format(value)} ${metric.displayUnit}`;
}

export function matchesWeight(weight: number | null, filter: string) {
  if (!filter) return true;
  if (weight === null) return false;
  if (filter === "light") return weight < 295;
  if (filter === "heavy") return weight > 305;
  return weight >= 295 && weight <= 305;
}

export function matchesHeadSize(head: number | null, filter: string) {
  if (!filter) return true;
  if (head === null) return false;
  if (filter === "small") return head <= 98;
  if (filter === "large") return head > 102;
  return head > 98 && head <= 102;
}

const comparisonFields = ["r1", "r2", "r3"] as const;

export function comparisonChoices(query: CatalogQuery) {
  return comparisonFields.map((field) => ({ field, slug: queryValue(query, field) }));
}

export function comparePath(slug?: string) {
  return slug ? `/compare?${new URLSearchParams({ r1: slug })}` : "/compare";
}
