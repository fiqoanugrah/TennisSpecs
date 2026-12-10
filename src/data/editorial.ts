export const equipmentCategories = {
  STRING: { label: "Senar", segment: "strings", description: "Jelajahi senar tenis, material, dan profilnya." },
  SHOE: { label: "Sepatu", segment: "shoes", description: "Lihat pilihan sepatu tenis dan spesifikasi modelnya." },
  GRIP: { label: "Grip", segment: "grips", description: "Jelajahi grip dan overgrip raket tenis." },
  ACCESSORY: { label: "Aksesori", segment: "accessories", description: "Jelajahi aksesori untuk setup dan perlengkapan lapangan." },
} as const;

export type EquipmentCategoryValue = keyof typeof equipmentCategories;

export const equipmentCategoryKeys = ["STRING", "SHOE", "GRIP", "ACCESSORY"] as const;

export const editorialSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validEditorialSlug(slug: string) {
  return slug.length <= 100 && editorialSlugPattern.test(slug);
}

export function equipmentPath(category: EquipmentCategoryValue, slug?: string) {
  const path = `/${equipmentCategories[category].segment}`;
  return slug ? `${path}/${slug}` : path;
}

export const articlePath = (slug: string) => `/articles/${slug}`;
export const brandPath = (slug: string) => `/brands/${slug}`;

export function readSpecLine(line: string) {
  const colon = line.indexOf(":");
  if (colon < 1) return null;
  const label = line.slice(0, colon).trim();
  const value = line.slice(colon + 1).trim();
  return label && value ? { label, value } : null;
}

export function articleBlocks(body: string) {
  return body.trim().split(/\r?\n\s*\r?\n/).map((block) => block.trim()).filter(Boolean);
}
