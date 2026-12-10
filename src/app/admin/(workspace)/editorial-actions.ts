"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { articlePath, brandPath, editorialSlugPattern, equipmentCategoryKeys, equipmentPath, readSpecLine } from "@/data/editorial";
import { requireAdmin } from "@/server/admin-auth";
import { MediaInputError, resolveMedia } from "@/server/admin-media";
import { getDb } from "@/server/db";

const slugSchema = z.string().max(100).regex(editorialSlugPattern).refine((slug) => slug !== "baru");
const field = (max: number) => z.string().trim().min(1).max(max);
const optionalSlug = z.union([z.literal(""), slugSchema]).transform((value) => value || null);
const articleForm = z.object({
  title: field(115), summary: field(280), body: field(20_000), relatedPlayerSlug: optionalSlug,
  relatedRacketSlug: optionalSlug, relatedEquipmentSlug: optionalSlug,
});
const specificationForm = z.string().max(4_000)
  .transform((text) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))
  .pipe(z.array(z.string().max(180).refine((line) => readSpecLine(line) !== null)).max(20));
const equipmentForm = z.object({
  name: field(100), description: field(950), brandId: z.string().max(120).transform((value) => value || null),
  specifications: specificationForm,
});
const brandForm = z.object({ name: field(100), description: field(950) });
const categoryForm = z.enum(equipmentCategoryKeys);

type Kind = "artikel" | "perlengkapan" | "merek";

function result(kind: Kind, slug: string | null, status: string): never {
  redirect(`/admin/${kind}/${slug ?? "baru"}?status=${status}`);
}

function slugFor(form: FormData, title: string) {
  const custom = form.get("slug");
  if (typeof custom === "string" && custom.trim()) return slugSchema.safeParse(custom.trim());
  const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-+$/g, "");
  return slugSchema.safeParse(slug);
}

function existingSlug(slug: string | null) {
  if (slug && !slugSchema.safeParse(slug).success) notFound();
  return slug;
}

async function optionalMedia(form: FormData) {
  const file = form.get("photoFile");
  const selected = form.get("photoId");
  return (file && typeof file !== "string" && file.size > 0) || (typeof selected === "string" && selected !== "")
    ? resolveMedia(form)
    : null;
}

function failure(kind: Kind, slug: string | null, error: unknown): never {
  if (error instanceof MediaInputError) result(kind, slug, `media-${error.code}`);
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") result(kind, slug, "duplicate");
  if (error && typeof error === "object" && "code" in error && error.code === "P2034") result(kind, slug, "stale");
  result(kind, slug, "failed");
}

export async function saveArticleDraft(currentSlug: string | null, form: FormData) {
  await requireAdmin();
  const existing = existingSlug(currentSlug);
  const input = articleForm.safeParse(Object.fromEntries(["title", "summary", "body", "relatedPlayerSlug", "relatedRacketSlug", "relatedEquipmentSlug"].map((key) => [key, form.get(key)])));
  if (!input.success) result("artikel", existing, "invalid");
  const slug = existing ? slugSchema.safeParse(existing) : slugFor(form, input.data.title);
  if (!slug.success) result("artikel", existing, "slug");
  const db = getDb();
  const article = existing ? await db.article.findUnique({ where: { slug: existing }, select: { id: true } }) : null;
  if (existing && !article) notFound();
  const { relatedPlayerSlug, relatedRacketSlug, relatedEquipmentSlug } = input.data;
  const publishedAt = { lte: new Date() };
  const [player, racket, item] = await Promise.all([
    relatedPlayerSlug ? db.player.findFirst({ where: { slug: relatedPlayerSlug, publishedAt }, select: { id: true } }) : null,
    relatedRacketSlug ? db.racket.findFirst({ where: { slug: relatedRacketSlug, publishedAt }, select: { id: true } }) : null,
    relatedEquipmentSlug ? db.equipmentItem.findFirst({ where: { slug: relatedEquipmentSlug, publishedAt }, select: { id: true } }) : null,
  ]);
  if (relatedPlayerSlug && !player || relatedRacketSlug && !racket || relatedEquipmentSlug && !item) result("artikel", existing, "reference");

  try {
    const data = { ...input.data, coverId: await optionalMedia(form), isDemo: form.get("isDemo") === "on" };
    if (article) {
      await db.articleDraft.upsert({ where: { articleId: article.id }, update: data, create: { ...data, articleId: article.id } });
    } else {
      await db.article.create({ data: { ...data, slug: slug.data, draft: { create: data } } });
    }
  } catch (error) {
    failure("artikel", existing, error);
  }
  revalidatePath("/admin/artikel");
  result("artikel", slug.data, "saved");
}

export async function publishArticleDraft(slug: string, form: FormData) {
  await requireAdmin();
  existingSlug(slug);
  let done;
  try {
    done = await getDb().$transaction(async (tx) => {
      const article = await tx.article.findUnique({ where: { slug }, include: { draft: true } });
      if (!article?.draft || article.draft.updatedAt.toISOString() !== form.get("version")) return false;
      const { articleId, updatedAt, ...data } = article.draft;
      const selected = await tx.articleDraft.deleteMany({ where: { articleId, updatedAt } });
      if (selected.count !== 1) return false;
      await tx.article.update({ where: { id: articleId }, data: { ...data, publishedAt: article.publishedAt ?? new Date() } });
      return true;
    });
  } catch (error) {
    failure("artikel", slug, error);
  }
  if (!done) result("artikel", slug, "stale");
  for (const path of ["/", "/search", "/articles", articlePath(slug), "/admin/artikel"]) revalidatePath(path);
  result("artikel", slug, "published");
}

export async function saveEquipmentDraft(currentSlug: string | null, form: FormData) {
  await requireAdmin();
  const existing = existingSlug(currentSlug);
  const input = equipmentForm.safeParse(Object.fromEntries(["name", "description", "brandId", "specifications"].map((key) => [key, form.get(key)])));
  if (!input.success) result("perlengkapan", existing, "invalid-equipment");
  const slug = existing ? slugSchema.safeParse(existing) : slugFor(form, input.data.name);
  if (!slug.success) result("perlengkapan", existing, "slug");
  const db = getDb();
  const item = existing ? await db.equipmentItem.findUnique({ where: { slug: existing }, select: { id: true, category: true } }) : null;
  if (existing && !item) notFound();
  const category = categoryForm.safeParse(item?.category ?? form.get("category"));
  if (!category.success) result("perlengkapan", existing, "invalid-equipment");
  if (input.data.brandId && !await db.brand.findFirst({ where: { id: input.data.brandId, publishedAt: { lte: new Date() } }, select: { id: true } })) result("perlengkapan", existing, "reference");

  try {
    const data = { ...input.data, imageId: await optionalMedia(form), isDemo: form.get("isDemo") === "on" };
    if (item) {
      await db.equipmentItemDraft.upsert({ where: { itemId: item.id }, update: data, create: { ...data, itemId: item.id } });
    } else {
      await db.equipmentItem.create({ data: { ...data, slug: slug.data, category: category.data, draft: { create: data } } });
    }
  } catch (error) {
    failure("perlengkapan", existing, error);
  }
  revalidatePath("/admin/perlengkapan");
  result("perlengkapan", slug.data, "saved");
}

export async function publishEquipmentDraft(slug: string, form: FormData) {
  await requireAdmin();
  existingSlug(slug);
  let item;
  try {
    item = await getDb().$transaction(async (tx) => {
      const found = await tx.equipmentItem.findUnique({ where: { slug }, include: { draft: true } });
      if (!found?.draft || found.draft.updatedAt.toISOString() !== form.get("version")) return null;
      const { itemId, updatedAt, ...data } = found.draft;
      const selected = await tx.equipmentItemDraft.deleteMany({ where: { itemId, updatedAt } });
      if (selected.count !== 1) return null;
      return tx.equipmentItem.update({ where: { id: itemId }, data: { ...data, publishedAt: found.publishedAt ?? new Date() }, select: { category: true } });
    });
  } catch (error) {
    failure("perlengkapan", slug, error);
  }
  if (!item) result("perlengkapan", slug, "stale");
  for (const path of ["/", "/search", "/equipment", equipmentPath(item.category), equipmentPath(item.category, slug), "/brands", "/admin/perlengkapan"]) revalidatePath(path);
  result("perlengkapan", slug, "published");
}

export async function saveBrandDraft(currentSlug: string | null, form: FormData) {
  await requireAdmin();
  const existing = existingSlug(currentSlug);
  const input = brandForm.safeParse({ name: form.get("name"), description: form.get("description") });
  if (!input.success) result("merek", existing, "invalid");
  const slug = existing ? slugSchema.safeParse(existing) : slugFor(form, input.data.name);
  if (!slug.success) result("merek", existing, "slug");
  const db = getDb();
  const brand = existing ? await db.brand.findUnique({ where: { slug: existing }, select: { id: true } }) : null;
  if (existing && !brand) notFound();
  try {
    const data = { ...input.data, isDemo: form.get("isDemo") === "on" };
    if (brand) {
      await db.brandDraft.upsert({ where: { brandId: brand.id }, update: data, create: { ...data, brandId: brand.id } });
    } else {
      await db.brand.create({ data: { ...data, slug: slug.data, draft: { create: data } } });
    }
  } catch (error) {
    failure("merek", existing, error);
  }
  revalidatePath("/admin/merek");
  result("merek", slug.data, "saved");
}

export async function publishBrandDraft(slug: string, form: FormData) {
  await requireAdmin();
  existingSlug(slug);
  let done;
  try {
    done = await getDb().$transaction(async (tx) => {
      const brand = await tx.brand.findUnique({ where: { slug }, include: { draft: true } });
      if (!brand?.draft || brand.draft.updatedAt.toISOString() !== form.get("version")) return false;
      const { brandId, updatedAt, ...data } = brand.draft;
      const selected = await tx.brandDraft.deleteMany({ where: { brandId, updatedAt } });
      if (selected.count !== 1) return false;
      await tx.brand.update({ where: { id: brandId }, data: { ...data, publishedAt: brand.publishedAt ?? new Date() } });
      if (brand.publishedAt && brand.name !== data.name) {
        const where = { brand: { equals: brand.name, mode: "insensitive" as const } };
        await tx.racket.updateMany({ where, data: { brand: data.name } });
        await tx.racketContentDraft.updateMany({ where, data: { brand: data.name } });
      }
      return true;
    });
  } catch (error) {
    failure("merek", slug, error);
  }
  if (!done) result("merek", slug, "stale");
  for (const path of ["/", "/search", "/brands", brandPath(slug), "/equipment", "/rackets", "/admin/merek"]) revalidatePath(path);
  result("merek", slug, "published");
}
