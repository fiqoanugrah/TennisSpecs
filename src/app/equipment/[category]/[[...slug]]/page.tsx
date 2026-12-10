import { notFound, redirect } from "next/navigation";
import { equipmentCategories, equipmentCategoryKeys, validEditorialSlug } from "@/data/editorial";

export default async function EquipmentAlias({ params }: {
  params: Promise<{ category: string; slug?: string[] }>;
}) {
  const { category, slug } = await params;
  const validCategory = category === "rackets" || equipmentCategoryKeys.some((key) => equipmentCategories[key].segment === category);
  if (!validCategory || (slug && (slug.length !== 1 || !validEditorialSlug(slug[0])))) notFound();
  redirect(slug ? `/${category}/${slug[0]}` : `/${category}`);
}
