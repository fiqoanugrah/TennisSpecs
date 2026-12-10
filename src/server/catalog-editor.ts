import "server-only";

import { z } from "zod";
import type { Prisma, RacketSpec } from "@/generated/prisma/client";

export const slugSchema = z.string().max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const setupStatuses = ["UNKNOWN", "REPORTED", "ESTIMATED", "VERIFIED"] as const;

export const retailFields = [
  { key: "weight-unstrung", label: "Berat tanpa senar", unit: "g", suffix: "g" },
  { key: "head-size", label: "Head size", unit: "in2", suffix: "in²" },
  { key: "string-pattern", label: "Pola senar", unit: null, suffix: "" },
  { key: "balance-unstrung", label: "Balance tanpa senar", unit: "mm", suffix: "mm" },
  { key: "length", label: "Panjang", unit: "in", suffix: "in" },
  { key: "beam", label: "Beam", unit: "mm", suffix: "mm" },
  { key: "swingweight", label: "Swingweight", unit: "kgcm2", suffix: "kg·cm²" },
  { key: "stiffness", label: "Stiffness", unit: "ra", suffix: "RA" },
  { key: "price", label: "Harga referensi", unit: "idr", suffix: "IDR" },
] as const;

export const setupFields = [
  { key: "berat-tanpa-senar", label: "Berat tanpa senar", example: "315 g" },
  { key: "head-size", label: "Head size", example: "98 in²" },
  { key: "tension-senar", label: "Tension senar", example: "23 kg" },
  { key: "balance-tanpa-senar", label: "Balance tanpa senar", example: "323 mm" },
  { key: "model-pro-stock", label: "Model pro stock", example: "Kode frame yang dilaporkan" },
  { key: "senar-utama", label: "Senar utama", example: "Nama model dan gauge" },
  { key: "senar-silang", label: "Senar silang", example: "Nama model dan gauge" },
  { key: "kustomisasi", label: "Kustomisasi", example: "Bobot tambahan atau grip" },
] as const;

type RetailField = (typeof retailFields)[number];
type SetupField = (typeof setupFields)[number];

const retailDraftSchema = z.array(z.object({
  key: z.enum(retailFields.map(({ key }) => key)),
  value: z.string().max(32),
})).max(retailFields.length);

const sourceUrl = z.httpUrl().max(500);
const evidenceFields = z.object({
  label: z.string().max(120),
  url: z.union([z.literal(""), sourceUrl]),
});

const setupClaimDraft = z.object({
  key: z.enum(setupFields.map(({ key }) => key)),
  value: z.string().max(120),
  status: z.enum(setupStatuses),
  note: z.string().max(240),
  source: evidenceFields,
  alternative: z.object({ value: z.string().min(1).max(120), source: evidenceFields }).optional(),
});

const setupDraftSchema = z.object({
  racketId: z.string().min(1).max(120),
  observedAt: z.union([z.iso.date(), z.literal("")]),
  baseVersion: z.number().int().positive().nullable(),
  changes: z.array(setupClaimDraft).max(setupFields.length),
});

export type RetailDraft = z.infer<typeof retailDraftSchema>;
export type SetupDraft = z.infer<typeof setupDraftSchema>;
type ClaimDraft = SetupDraft["changes"][number];

export class CatalogInputError extends Error {}

export async function availableBrands(db: Pick<Prisma.TransactionClient, "brand">) {
  return (await db.brand.findMany({
    where: { publishedAt: { lte: new Date() } }, orderBy: { name: "asc" }, select: { name: true },
  })).map(({ name }) => name);
}

function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function normalizeRetailInput(field: RetailField, value: string) {
  if (!value) return "";
  if (!field.unit) {
    const pattern = /^(\d{1,2})\s*[x×]\s*(\d{1,2})$/i.exec(value);
    if (!pattern || !Number(pattern[1]) || !Number(pattern[2])) {
      throw new CatalogInputError("Isi pola senar seperti 16 × 19 atau kosongkan jika belum diketahui.");
    }
    return `${Number(pattern[1])} × ${Number(pattern[2])}`;
  }

  const numericFormat = field.key === "price" ? /^\d{1,7}$/ : /^\d{1,7}(?:[.,]\d{1,3})?$/;
  const amount = Number(value.replace(",", "."));
  if (!numericFormat.test(value) || amount <= 0) {
    throw new CatalogInputError(`Isi ${field.label.toLowerCase()} dengan angka dalam ${field.suffix} atau kosongkan jika belum diketahui.`);
  }
  return String(amount);
}

export function readRetailDraft(value: unknown): RetailDraft {
  return value === null || value === undefined ? [] : retailDraftSchema.parse(value);
}

export function readSetupDraft(value: unknown): SetupDraft | null {
  return value === null || value === undefined ? null : setupDraftSchema.parse(value);
}

export function retailInputs(specs: RacketSpec[], draft: RetailDraft = []) {
  return retailFields.map((field) => {
    const replacement = draft.find(({ key }) => key === field.key);
    const saved = specs.find(({ key }) => key === field.key);
    const live = !field.unit ? (saved?.value ?? "") : (saved?.unit === field.unit ? saved.numericValue?.toString() ?? "" : "");
    return { ...field, value: replacement?.value ?? live };
  });
}

export function parseRetailForm(form: FormData, specs: RacketSpec[], previousDraft: RetailDraft): RetailDraft {
  if (!form.has("retail-editor")) return previousDraft;
  return retailInputs(specs).flatMap((field) => {
    const value = normalizeRetailInput(field, formText(form, `retail-${field.key}`));
    return value === field.value ? [] : [{ key: field.key, value }];
  });
}

export async function applyRetailDraft(tx: Prisma.TransactionClient, racketId: string, draft: RetailDraft) {
  if (!draft.length) return;
  const last = await tx.racketSpec.findFirst({ where: { racketId }, orderBy: { position: "desc" }, select: { position: true } });
  let nextPosition = (last?.position ?? -1) + 1;
  for (const change of draft) {
    const field = retailFields.find(({ key }) => key === change.key)!;
    const value = normalizeRetailInput(field, change.value);
    const where = { racketId, key: change.key };
    if (!value) {
      await tx.racketSpec.deleteMany({ where });
      continue;
    }

    const data = {
      label: field.label, value: field.unit === "idr" ? `Rp${Number(value).toLocaleString("id-ID")}` :
        field.unit ? `${value} ${field.suffix}` : value,
      numericValue: field.unit ? Number(value) : null, unit: field.unit,
    };
    await tx.racketSpec.upsert({
      where: { racketId_key: where }, update: data,
      create: { ...data, ...where, position: nextPosition++ },
    });
  }
}

export function latestSetup(db: Pick<Prisma.TransactionClient, "playerSetup">, playerId: string, now = new Date()) {
  return db.playerSetup.findFirst({
    where: { playerId, publishedAt: { lte: now } },
    orderBy: [{ publishedAt: "desc" }, { version: "desc" }],
    include: { claims: { orderBy: [{ position: "asc" }, { id: "asc" }], include: { evidence: { include: { source: true } } } } },
  });
}

type ActiveSetup = Awaited<ReturnType<typeof latestSetup>>;

function activeInputs(setup: ActiveSetup, field: SetupField): ClaimDraft {
  const claim = setup?.claims.find(({ key, isPrimary }) => key === field.key && isPrimary);
  const source = claim?.evidence.find((entry) => entry.source.url)?.source;
  return {
    key: field.key,
    value: claim?.value ?? "",
    status: claim?.status ?? "UNKNOWN",
    note: claim?.note ?? "",
    source: { url: source?.url ?? "", label: source?.label ?? "" },
  };
}

export function setupInputs(setup: ActiveSetup, draft: SetupDraft | null) {
  return {
    racketId: draft?.racketId ?? setup?.racketId ?? "",
    observedAt: draft?.observedAt ?? setup?.observedAt?.toISOString().slice(0, 10) ?? "",
    claims: setupFields.map((field) => ({
      ...field,
      ...(draft?.changes.find(({ key }) => key === field.key) ?? activeInputs(setup, field)),
    })),
  };
}

function samePrimary(left: ClaimDraft, right: ClaimDraft) {
  return left.value === right.value && left.status === right.status && left.note === right.note &&
    left.source.label === right.source.label && left.source.url === right.source.url;
}

export function parseSetupForm(form: FormData, setup: ActiveSetup, previousDraft: SetupDraft | null, isDemo: boolean): SetupDraft | null {
  if (!form.has("setup-editor")) return previousDraft;

  const racketId = formText(form, "setup-racket");
  const observedAt = formText(form, "setup-observed");
  const changes = setupFields.flatMap((field) => {
    const previous = activeInputs(setup, field);
    const prefix = `setup-${field.key}`;
    const secondary = { value: formText(form, `${prefix}-alt`), source: { url: formText(form, `${prefix}-alt-url`), label: "" } };
    const entered = setupClaimDraft.safeParse({
      key: field.key,
      value: formText(form, `${prefix}-value`),
      status: formText(form, `${prefix}-status`),
      note: formText(form, `${prefix}-note`),
      source: { url: formText(form, `${prefix}-url`), label: formText(form, `${prefix}-source`) },
      alternative: secondary.value || secondary.source.url ? secondary : undefined,
    });
    if (!entered.success) throw new CatalogInputError(`Periksa nilai dan tautan sumber untuk ${field.label.toLowerCase()}.`);
    const claim = entered.data;
    if (samePrimary(claim, previous) && !claim.alternative) return [];
    if (Boolean(claim.value) !== (claim.status !== "UNKNOWN")) {
      throw new CatalogInputError(`Isi nilai dan status ${field.label.toLowerCase()}, atau pilih Belum diketahui dan kosongkan nilainya.`);
    }
    if (isDemo && claim.status === "VERIFIED") throw new CatalogInputError("Klaim simulasi dapat ditandai Dilaporkan, Estimasi, atau Belum diketahui.");
    if ((!isDemo && claim.value && !claim.source.url) || (claim.source.label && !claim.source.url)) {
      throw new CatalogInputError(`Masukkan tautan sumber untuk ${field.label.toLowerCase()}.`);
    }
    if (claim.alternative && (!claim.alternative.source.url || !claim.value || claim.alternative.value === claim.value)) {
      throw new CatalogInputError(`Nilai alternatif ${field.label.toLowerCase()} perlu berbeda dari nilai utama dan memiliki tautan sumber.`);
    }
    return [claim];
  });

  const changed = changes.length || racketId !== (setup?.racketId ?? "") || observedAt !== (setup?.observedAt?.toISOString().slice(0, 10) ?? "");
  if (!changed) return null;
  const result = setupDraftSchema.safeParse({ racketId, observedAt, baseVersion: setup?.version ?? null, changes });
  if (!result.success) throw new CatalogInputError("Pilih raket terbit dan gunakan tanggal observasi yang valid untuk setup ini.");
  return result.data;
}

export async function canUseSetupRacket(
  db: Pick<Prisma.TransactionClient, "racket">, draft: SetupDraft, isDemo: boolean, now = new Date(),
) {
  return Boolean(await db.racket.findFirst({
    where: { id: draft.racketId, publishedAt: { lte: now }, ...(!isDemo ? { isDemo: false } : {}) },
    select: { id: true },
  }));
}

function evidenceCreate(source: ClaimDraft["source"], observedAt: Date | null, isDemo: boolean) {
  if (!source.url) return undefined;
  const label = source.label || new URL(source.url).hostname;
  return { create: { observedAt, source: { create: { label, url: source.url, isDemo } } } };
}

export async function publishSetupDraft(
  tx: Prisma.TransactionClient, playerId: string, draft: SetupDraft, isDemo: boolean, now: Date,
) {
  const previous = await latestSetup(tx, playerId, now);
  if ((previous?.version ?? null) !== draft.baseVersion || !await canUseSetupRacket(tx, draft, isDemo, now)) {
    throw new CatalogInputError("Setup terbaru atau raket terkait sudah berubah. Simpan kembali draft sebelum menerbitkan.");
  }

  const observedAt = draft.observedAt ? new Date(`${draft.observedAt}T00:00:00.000Z`) : null;
  const precedingClaims = previous?.racketId === draft.racketId ? previous.claims : [];
  const changedKeys = new Set<string>(draft.changes.map(({ key }) => key));
  const existingClaims = precedingClaims.filter((claim) => !claim.isPrimary || !changedKeys.has(claim.key));
  const existingPrimary = new Set(existingClaims.filter(({ isPrimary }) => isPrimary).map(({ key }) => key));
  const maxVersion = await tx.playerSetup.aggregate({ where: { playerId }, _max: { version: true } });
  const claims: Prisma.SetupClaimCreateWithoutSetupInput[] = existingClaims.map((claim) => ({
    key: claim.key, label: claim.label, value: claim.value, status: claim.status, note: claim.note,
    position: claim.position, isPrimary: claim.isPrimary,
    evidence: { create: claim.evidence.map(({ sourceId, observedAt }) => ({ source: { connect: { id: sourceId } }, observedAt })) },
  }));

  for (const [position, field] of setupFields.entries()) {
    const claim = draft.changes.find(({ key }) => key === field.key);
    if (existingPrimary.has(field.key)) continue;
    claims.push({
      key: field.key, label: field.label, value: claim?.value || null, status: claim?.status ?? "UNKNOWN",
      note: claim?.note ?? "", position, isPrimary: true,
      evidence: claim ? evidenceCreate(claim.source, observedAt, isDemo) : undefined,
    });
    if (claim?.alternative) {
      claims.push({
        key: field.key, label: field.label, value: claim.alternative.value, status: "REPORTED", note: "Laporan alternatif.",
        position, isPrimary: false, evidence: evidenceCreate(claim.alternative.source, observedAt, isDemo),
      });
    }
  }

  await tx.playerSetup.create({
    data: { playerId, racketId: draft.racketId, version: (maxVersion._max.version ?? 0) + 1, observedAt, publishedAt: now, claims: { create: claims } },
  });
}
