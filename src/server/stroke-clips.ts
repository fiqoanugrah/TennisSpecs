import "server-only";
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { mkdir, open, unlink } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { z } from "zod";
import { MIN_STROKE_QUALITY, strokeSignatureSchema, type StrokeHand } from "@/lib/strokes/matching";
import { Prisma, type StrokeKind } from "@/generated/prisma/client";
import { hasAdminSession, requireAdmin } from "./admin-auth";
import { getDb } from "./db";
import { publicOrigin } from "./seo";

const maxUploadBytes = 8 * 1024 * 1024;
const clipKeyPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.mp4$/;
const recordId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const mp4Brands = /^(isom|iso[2-9]|mp4[12]|avc1|dash|M4V |cmf[clsv]|hev1|hvc1)$/;

export class StrokeClipInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StrokeClipInputError";
  }
}

function clipDirectory() {
  const configured = process.env.TENNISSPECS_CLIP_DIR;
  if (!configured) return resolve("work", "clips");
  if (!isAbsolute(configured)) throw new Error("TENNISSPECS_CLIP_DIR harus berupa path absolut.");
  return configured;
}

function httpsSource(value: string) {
  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

const clipMetadata = z.object({
  playerId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, "Pilih pemain untuk klip referensi."),
  title: z.string().trim().min(1, "Isi judul klip.").max(120, "Judul maksimal 120 karakter."),
  kind: z.enum(["FOREHAND", "BACKHAND"], { error: "Pilih jenis pukulan yang tersedia." }).default("FOREHAND"),
  angle: z.enum(["SIDE", "REAR"], { error: "Pilih sudut kamera yang tersedia." }),
  hand: z.enum(["RIGHT", "LEFT"], { error: "Pilih tangan pemukul." }),
  sourceUrl: z.string().trim().max(500, "Tautan sumber maksimal 500 karakter.")
    .refine(httpsSource, "Tautan sumber harus menggunakan HTTPS.").nullish(),
  credit: z.string().trim().min(1, "Isi kredit video.").max(160, "Kredit maksimal 160 karakter."),
  rightsNote: z.string().trim().min(1, "Isi catatan hak penggunaan video.")
    .max(1000, "Catatan hak penggunaan maksimal 1.000 karakter."),
});

type ClipUpload = z.input<typeof clipMetadata> & {
  observedAt?: string | Date | null;
  video: File;
  preview?: File | null;
  signature?: unknown;
};

function observedDate(value: ClipUpload["observedAt"]) {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith("0000-")) {
    const parsed = new Date(value);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return parsed;
  }
  throw new StrokeClipInputError("Tanggal observasi tidak valid.");
}

type Mp4Box = { type: string; payload: number; end: number };

function readMp4Boxes(bytes: Buffer, start: number, end: number): Mp4Box[] {
  const boxes: Mp4Box[] = [];
  for (let offset = start; offset < end;) {
    const remaining = end - offset;
    if (remaining < 8 || boxes.length >= 1024) return [];
    let size = bytes.readUInt32BE(offset);
    let header = 8;
    if (size === 1) {
      header = 16;
      if (remaining < header) return [];
      const longSize = bytes.readBigUInt64BE(offset + 8);
      if (longSize > BigInt(remaining)) return [];
      size = Number(longSize);
    } else if (size === 0) {
      size = remaining;
    }
    if (size < header || size > remaining) return [];
    boxes.push({ type: bytes.toString("latin1", offset + 4, offset + 8), payload: offset + header, end: offset + size });
    offset += size;
  }
  return boxes;
}

function containsMp4Video(bytes: Buffer) {
  const boxes = readMp4Boxes(bytes, 0, bytes.length);
  const ftyp = boxes.find(({ type }) => type === "ftyp");
  const moov = boxes.find(({ type }) => type === "moov");
  if (!ftyp || ftyp.end - ftyp.payload < 8 || !moov) return false;
  if (!boxes.some(({ type, payload, end }) => type === "mdat" && end > payload)) return false;

  let recognizedBrand = mp4Brands.test(bytes.toString("latin1", ftyp.payload, ftyp.payload + 4));
  for (let offset = ftyp.payload + 8; !recognizedBrand && offset + 4 <= ftyp.end; offset += 4) {
    recognizedBrand = mp4Brands.test(bytes.toString("latin1", offset, offset + 4));
  }
  if (!recognizedBrand) return false;

  return readMp4Boxes(bytes, moov.payload, moov.end).some((track) => {
    if (track.type !== "trak") return false;
    const media = readMp4Boxes(bytes, track.payload, track.end).find(({ type }) => type === "mdia");
    if (!media) return false;
    const handler = readMp4Boxes(bytes, media.payload, media.end).find(({ type }) => type === "hdlr");
    return handler && handler.end - handler.payload >= 12
      && bytes.toString("latin1", handler.payload + 8, handler.payload + 12) === "vide";
  });
}

async function readMp4(file: File, label: string) {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!/\.mp4$/i.test(file.name) || !containsMp4Video(bytes)) {
    throw new StrokeClipInputError(label + " harus berupa video MP4 yang valid.");
  }
  return bytes;
}

function parseSignature(value: unknown, hand: StrokeHand) {
  const result = strokeSignatureSchema.safeParse(value);
  return result.success && result.data.hand === hand && result.data.quality >= MIN_STROKE_QUALITY
    ? result.data
    : null;
}

const publicFields = {
  id: true, title: true, kind: true, angle: true, hand: true, observedAt: true, sourceUrl: true, credit: true,
  videoKey: true, previewKey: true, signature: true,
  player: { select: { id: true, slug: true, name: true, isDemo: true, publishedAt: true } },
} as const satisfies Prisma.StrokeClipSelect;

function clipUrls(clip: { videoKey: string; previewKey: string | null }) {
  return {
    videoUrl: "/clips/" + clip.videoKey,
    previewUrl: clip.previewKey && clipKeyPattern.test(clip.previewKey) ? "/clips/" + clip.previewKey : null,
  };
}

function publicClip(clip: Prisma.StrokeClipGetPayload<{ select: typeof publicFields }>) {
  return {
    id: clip.id,
    title: clip.title,
    kind: clip.kind,
    angle: clip.angle,
    hand: clip.hand,
    observedAt: clip.observedAt,
    sourceUrl: clip.sourceUrl && httpsSource(clip.sourceUrl) ? clip.sourceUrl : null,
    credit: clip.credit,
    ...clipUrls(clip),
    signature: clip.kind === "FOREHAND" ? parseSignature(clip.signature, clip.hand) : null,
    player: { slug: clip.player.slug, name: clip.player.name, isDemo: clip.player.isDemo },
  };
}

function publicVisibility(now: Date): Prisma.StrokeClipWhereInput {
  return {
    publishedAt: { lte: now },
    player: { publishedAt: { lte: now }, ...(publicOrigin() ? { isDemo: false } : {}) },
  };
}

export async function listPublicStrokeClips(playerSlug?: string, kind?: StrokeKind) {
  if (playerSlug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(playerSlug)) return [];
  const clips = await getDb().strokeClip.findMany({
    where: {
      AND: [publicVisibility(new Date()), ...(playerSlug ? [{ player: { slug: playerSlug } }] : [])],
      ...(kind ? { kind } : {}),
    },
    select: publicFields,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: 60,
  });
  return clips.filter(({ videoKey }) => clipKeyPattern.test(videoKey)).map(publicClip);
}

export async function listStudioStrokeClips() {
  await requireAdmin();
  const clips = await getDb().strokeClip.findMany({
    select: { ...publicFields, rightsNote: true, publishedAt: true, createdAt: true, updatedAt: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return clips.map((clip) => ({
    ...publicClip(clip),
    rightsNote: clip.rightsNote,
    publishedAt: clip.publishedAt,
    createdAt: clip.createdAt,
    updatedAt: clip.updatedAt,
    player: clip.player,
  }));
}

export async function createStrokeClip(input: ClipUpload) {
  await requireAdmin();
  const sourceUrl = typeof input.sourceUrl === "string" ? input.sourceUrl.trim() || null : input.sourceUrl;
  const metadata = clipMetadata.safeParse({ ...input, sourceUrl });
  if (!metadata.success) throw new StrokeClipInputError(metadata.error.issues[0].message);

  const signature = metadata.data.kind === "FOREHAND"
    ? parseSignature(input.signature, metadata.data.hand)
    : Prisma.DbNull;
  if (!signature) throw new StrokeClipInputError("Analisis video perlu diulang dengan tangan pemukul yang sesuai dan gerakan yang terlihat jelas.");
  const observedAt = observedDate(input.observedAt);

  const { video, preview } = input;
  if (!(video instanceof File) || video.size === 0) throw new StrokeClipInputError("Unggah video referensi MP4.");
  if (preview != null && (!(preview instanceof File) || preview.size === 0)) {
    throw new StrokeClipInputError("Unggah pratinjau MP4 atau kosongkan kolom pratinjau.");
  }
  if (video.size + (preview?.size ?? 0) > maxUploadBytes) {
    throw new StrokeClipInputError("Total ukuran video utama dan pratinjau maksimal 8 MB.");
  }

  const db = getDb();
  const player = await db.player.findUnique({ where: { id: metadata.data.playerId }, select: { id: true } });
  if (!player) throw new StrokeClipInputError("Pemain yang dipilih tidak ditemukan.");

  const [videoBytes, previewBytes] = await Promise.all([
    readMp4(video, "Klip referensi"),
    preview ? readMp4(preview, "Klip pratinjau") : null,
  ]);

  const directory = clipDirectory();
  await mkdir(directory, { mode: 0o700, recursive: true });
  const createdFiles: string[] = [];
  async function saveFile(bytes: Buffer) {
    const key = randomUUID() + ".mp4";
    const path = join(directory, key);
    const handle = await open(/* turbopackIgnore: true */ path, "wx", 0o600);
    createdFiles.push(path);
    try {
      await handle.writeFile(bytes);
    } finally {
      await handle.close();
    }
    return key;
  }

  try {
    const videoKey = await saveFile(videoBytes);
    const previewKey = previewBytes ? await saveFile(previewBytes) : null;
    const clip = await db.strokeClip.create({
      data: { ...metadata.data, observedAt, signature, videoKey, previewKey },
      select: { id: true },
    });
    return clip.id;
  } catch (error) {
    await Promise.allSettled(createdFiles.map((path) => unlink(/* turbopackIgnore: true */ path)));
    throw error;
  }
}

export async function publishStrokeClip(id: string) {
  await requireAdmin();
  if (!recordId.safeParse(id).success) throw new StrokeClipInputError("Klip referensi tidak ditemukan.");
  const db = getDb();
  const clip = await db.strokeClip.findUnique({
    where: { id },
    select: { signature: true, kind: true, hand: true, publishedAt: true },
  });
  if (!clip) throw new StrokeClipInputError("Klip referensi tidak ditemukan.");
  if (clip.kind === "FOREHAND" && !parseSignature(clip.signature, clip.hand)) {
    throw new StrokeClipInputError("Klip forehand memerlukan hasil analisis yang valid sebelum diterbitkan.");
  }
  if (clip.publishedAt) return;

  const now = new Date();
  const update = await db.strokeClip.updateMany({
    where: { id, publishedAt: null, player: { publishedAt: { lte: now } } },
    data: { publishedAt: now },
  });
  if (!update.count && !(await db.strokeClip.findUnique({ where: { id }, select: { publishedAt: true } }))?.publishedAt) {
    throw new StrokeClipInputError("Terbitkan profil pemain sebelum menerbitkan klip referensinya.");
  }
}

export async function withdrawStrokeClip(id: string) {
  await requireAdmin();
  if (!recordId.safeParse(id).success) throw new StrokeClipInputError("Klip referensi tidak ditemukan.");
  const result = await getDb().strokeClip.updateMany({ where: { id }, data: { publishedAt: null } });
  if (!result.count) throw new StrokeClipInputError("Klip referensi tidak ditemukan.");
}

export async function openReadableStrokeClip(key: string) {
  if (!clipKeyPattern.test(key)) return null;

  const db = getDb();
  const file = { OR: [{ videoKey: key }, { previewKey: key }] };
  const select = { id: true } as const;
  const clip = await db.strokeClip.findFirst({ where: { ...file, ...publicVisibility(new Date()) }, select });
  if (!clip && !(await hasAdminSession() && await db.strokeClip.findFirst({ where: file, select }))) return null;

  const filename = join(/* turbopackIgnore: true */ clipDirectory(), key);
  try {
    const handle = await open(/* turbopackIgnore: true */ filename, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stats = await handle.stat();
      if (stats.isFile() && stats.size > 0 && stats.size <= maxUploadBytes) return { handle, size: stats.size };
    } catch (error) {
      await handle.close();
      throw error;
    }
    await handle.close();
    return null;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ELOOP") return null;
    throw error;
  }
}
