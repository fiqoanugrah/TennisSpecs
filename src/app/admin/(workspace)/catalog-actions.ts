"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/server/admin-auth";
import { MediaInputError, resolveMedia } from "@/server/admin-media";
import {
  applyRetailDraft, canUseSetupRacket, CatalogInputError, latestSetup, parseRetailForm, parseSetupForm,
  publishSetupDraft, readRetailDraft, readSetupDraft, slugSchema,
} from "@/server/catalog-editor";
import { getDb } from "@/server/db";

const field = (max: number) => z.string().trim().min(1).max(max);

const playerFields = z.object({
  name: field(100),
  country: field(80),
  tour: field(80),
  hand: field(80),
  description: field(1200),
});

const racketFields = z.object({
  name: field(100),
  brand: field(80),
  description: field(1200),
  character: z.string().max(800)
    .transform((value) => [...new Set(value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean))])
    .pipe(z.array(field(60)).max(12)),
});

type PublishStatus = "published" | "missing-draft" | "stale-draft";
type EditorKind = "pemain" | "raket";

function editorUrl(kind: EditorKind, slug: string, status: string, message?: string) {
  const query = new URLSearchParams({ status });
  if (message) query.set("message", message);
  return `/admin/${kind}/${slug}?${query}`;
}

function validateSlug(slug: string) {
  if (!slugSchema.safeParse(slug).success || slug === "baru") notFound();
}

function newSlug(form: FormData, name: string) {
  const supplied = form.get("slug");
  const generated = name.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "");
  const value = typeof supplied === "string" && supplied.trim() ? supplied.trim() : generated;
  return value !== "baru" && slugSchema.safeParse(value).success ? value : null;
}

function handleError(error: unknown, kind: EditorKind, slug: string): never {
  if (error instanceof MediaInputError || error instanceof CatalogInputError) {
    redirect(editorUrl(kind, slug, "input", error.message));
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" && slug === "baru") {
    redirect(editorUrl(kind, slug, "duplicate"));
  }
  redirect(editorUrl(kind, slug, "failed"));
}

function refreshPublic(kind: EditorKind, slug: string) {
  revalidatePath("/");
  revalidatePath("/players");
  revalidatePath("/rackets");
  revalidatePath("/compare");
  revalidatePath(`/${kind === "pemain" ? "players" : "rackets"}/${slug}`);
}

function parsePlayer(form: FormData) {
  return playerFields.safeParse({
    name: form.get("name"), country: form.get("country"), tour: form.get("tour"),
    hand: form.get("hand"), description: form.get("description"),
  });
}

function parseRacket(form: FormData) {
  return racketFields.safeParse({
    name: form.get("name"), brand: form.get("brand"), description: form.get("description"),
    character: form.get("character"),
  });
}

export async function createPlayerDraft(form: FormData) {
  await requireAdmin();
  const fields = parsePlayer(form);
  if (!fields.success) redirect(editorUrl("pemain", "baru", "invalid"));
  const slug = newSlug(form, fields.data.name);
  if (!slug) redirect(editorUrl("pemain", "baru", "slug"));

  const db = getDb();
  if (await db.player.findUnique({ where: { slug }, select: { id: true } })) redirect(editorUrl("pemain", "baru", "duplicate"));
  try {
    const portraitId = await resolveMedia(form);
    const data = { ...fields.data, portraitId };
    await db.player.create({ data: { ...data, slug, isDemo: form.get("isDemo") === "on", contentDraft: { create: data } } });
  } catch (error) {
    handleError(error, "pemain", "baru");
  }
  redirect(editorUrl("pemain", slug, "created"));
}

export async function createRacketDraft(form: FormData) {
  await requireAdmin();
  const fields = parseRacket(form);
  if (!fields.success) redirect(editorUrl("raket", "baru", "invalid"));
  const slug = newSlug(form, fields.data.name);
  if (!slug) redirect(editorUrl("raket", "baru", "slug"));

  const db = getDb();
  if (await db.racket.findUnique({ where: { slug }, select: { id: true } })) redirect(editorUrl("raket", "baru", "duplicate"));
  try {
    const imageId = await resolveMedia(form);
    const data = { ...fields.data, imageId };
    await db.racket.create({ data: { ...data, slug, isDemo: form.get("isDemo") === "on", contentDraft: { create: data } } });
  } catch (error) {
    handleError(error, "raket", "baru");
  }
  redirect(editorUrl("raket", slug, "created"));
}

export async function savePlayerDraft(slug: string, form: FormData) {
  await requireAdmin();
  validateSlug(slug);
  const fields = parsePlayer(form);
  if (!fields.success) redirect(editorUrl("pemain", slug, "invalid"));

  const db = getDb();
  const player = await db.player.findUnique({
    where: { slug }, select: { id: true, isDemo: true, contentDraft: { select: { setupDraft: true } } },
  });
  if (!player) notFound();

  try {
    const activeSetup = await latestSetup(db, player.id);
    const setupDraft = parseSetupForm(form, activeSetup, readSetupDraft(player.contentDraft?.setupDraft), player.isDemo);
    if (setupDraft && !await canUseSetupRacket(db, setupDraft, player.isDemo)) {
      throw new CatalogInputError("Pilih raket terbit yang sesuai dengan jenis profil ini.");
    }
    const portraitId = await resolveMedia(form);
    const data = { ...fields.data, portraitId, setupDraft: setupDraft ?? Prisma.DbNull };
    await db.playerContentDraft.upsert({
      where: { playerId: player.id }, create: { playerId: player.id, ...data }, update: data,
    });
  } catch (error) {
    handleError(error, "pemain", slug);
  }
  redirect(editorUrl("pemain", slug, "saved"));
}

export async function saveRacketDraft(slug: string, form: FormData) {
  await requireAdmin();
  validateSlug(slug);
  const fields = parseRacket(form);
  if (!fields.success) redirect(editorUrl("raket", slug, "invalid"));

  const db = getDb();
  const racket = await db.racket.findUnique({
    where: { slug }, include: { specs: true, contentDraft: { select: { specDraft: true } } },
  });
  if (!racket) notFound();

  try {
    const specDraft = parseRetailForm(form, racket.specs, readRetailDraft(racket.contentDraft?.specDraft));
    const imageId = await resolveMedia(form);
    const data = { ...fields.data, imageId, specDraft: specDraft.length ? specDraft : Prisma.DbNull };
    await db.racketContentDraft.upsert({
      where: { racketId: racket.id }, create: { racketId: racket.id, ...data }, update: data,
    });
  } catch (error) {
    handleError(error, "raket", slug);
  }
  redirect(editorUrl("raket", slug, "saved"));
}

export async function publishPlayerDraft(slug: string, form: FormData) {
  await requireAdmin();
  validateSlug(slug);
  const db = getDb();
  const player = await db.player.findUnique({ where: { slug }, select: { id: true } });
  if (!player) notFound();
  let status: PublishStatus;
  try {
    status = await db.$transaction(async (tx) => {
      const draft = await tx.playerContentDraft.findUnique({ where: { playerId: player.id }, include: { player: { select: { publishedAt: true, isDemo: true } } } });
      if (!draft) return "missing-draft";
      if (draft.updatedAt.toISOString() !== form.get("draftVersion")) return "stale-draft";

      const selected = await tx.playerContentDraft.deleteMany({ where: { playerId: player.id, updatedAt: draft.updatedAt } });
      if (selected.count !== 1) return "stale-draft";
      const { name, country, tour, hand, description, portraitId } = draft;
      const now = new Date();
      const setupDraft = readSetupDraft(draft.setupDraft);
      if (setupDraft) await publishSetupDraft(tx, player.id, setupDraft, draft.player.isDemo, now);
      await tx.player.update({
        where: { id: player.id }, data: { name, country, tour, hand, description, portraitId, publishedAt: draft.player.publishedAt ?? now },
      });
      return "published";
    });
  } catch (error) {
    handleError(error, "pemain", slug);
  }
  if (status === "published") refreshPublic("pemain", slug);
  redirect(editorUrl("pemain", slug, status));
}

export async function publishRacketDraft(slug: string, form: FormData) {
  await requireAdmin();
  validateSlug(slug);
  const db = getDb();
  const racket = await db.racket.findUnique({ where: { slug }, select: { id: true } });
  if (!racket) notFound();
  let status: PublishStatus;
  try {
    status = await db.$transaction(async (tx) => {
      const draft = await tx.racketContentDraft.findUnique({ where: { racketId: racket.id }, include: { racket: { select: { publishedAt: true } } } });
      if (!draft) return "missing-draft";
      if (draft.updatedAt.toISOString() !== form.get("draftVersion")) return "stale-draft";

      const selected = await tx.racketContentDraft.deleteMany({ where: { racketId: racket.id, updatedAt: draft.updatedAt } });
      if (selected.count !== 1) return "stale-draft";
      const { name, brand, description, imageId, character } = draft;
      await applyRetailDraft(tx, racket.id, readRetailDraft(draft.specDraft));
      await tx.racket.update({
        where: { id: racket.id }, data: { name, brand, description, imageId, character, publishedAt: draft.racket.publishedAt ?? new Date() },
      });
      return "published";
    });
  } catch (error) {
    handleError(error, "raket", slug);
  }
  if (status === "published") refreshPublic("raket", slug);
  redirect(editorUrl("raket", slug, status));
}
