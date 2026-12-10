import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import sharp from "sharp";
import { hasAdminSession, requireAdmin } from "./admin-auth";
import { getDb } from "./db";

const maximumBytes = 8 * 1024 * 1024;
const maximumPixels = 32_000_000;
const fileKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.jpg$/;

export const mediaErrorText = {
  missing: "Pilih foto dari pustaka atau unggah foto baru.",
  size: "Ukuran foto maksimal 8 MB.",
  format: "Gunakan foto JPG, PNG, atau WebP yang valid dengan maksimal 32 megapiksel.",
  alt: "Isi deskripsi foto antara 1 dan 180 karakter.",
  credit: "Kredit foto maksimal 180 karakter.",
  save: "Foto belum tersimpan. Coba unggah lagi.",
} as const;

export class MediaInputError extends Error {
  constructor(readonly code: keyof typeof mediaErrorText) {
    super(mediaErrorText[code]);
    this.name = "MediaInputError";
  }
}

function mediaDirectory() {
  const directory = process.env.TENNISSPECS_MEDIA_DIR ?? resolve("work/media");
  if (!isAbsolute(directory)) throw new Error("TENNISSPECS_MEDIA_DIR harus berupa path absolut.");
  return directory;
}

function uploadedFile(form: FormData) {
  const value = form.get("photoFile");
  if (!value || typeof value === "string" || value.size === 0) return null;
  return value;
}

function fieldText(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function imageFormat(bytes: Buffer) {
  if (bytes.length < 12) return undefined;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return undefined;
}

async function optimizeImage(file: File) {
  if (file.size > maximumBytes) throw new MediaInputError("size");

  try {
    const source = Buffer.from(await file.arrayBuffer());
    const expected = imageFormat(source);
    if (!expected) throw new MediaInputError("format");

    const pipeline = sharp(source, { failOn: "error", limitInputPixels: maximumPixels });
    const metadata = await pipeline.metadata();
    if (metadata.format !== expected || (metadata.pages ?? 1) > 1) throw new MediaInputError("format");

    return await pipeline
      .rotate()
      .resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "white" })
      .jpeg({ quality: 88 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new MediaInputError("format");
  }
}

async function persistPhoto(file: File, form: FormData) {
  const alt = fieldText(form, "photoAlt");
  const credit = fieldText(form, "photoCredit");
  if (!alt || alt.length > 180) throw new MediaInputError("alt");
  if (credit.length > 180) throw new MediaInputError("credit");

  const { data, info } = await optimizeImage(file);
  const key = `${randomUUID()}.jpg`;
  const directory = mediaDirectory();
  const filename = join(directory, key);

  await mkdir(directory, { recursive: true, mode: 0o700 });
  const handle = await open(filename, "wx", 0o600);

  try {
    await handle.writeFile(data).finally(() => handle.close());
    return await getDb().mediaAsset.create({
      data: { path: `/media/${key}`, alt, credit: credit || null, width: info.width, height: info.height },
      select: { id: true },
    });
  } catch (error) {
    await unlink(filename).catch(() => undefined);
    throw error;
  }
}

export async function listMediaAssets() {
  await requireAdmin();
  return getDb().mediaAsset.findMany({
    orderBy: { id: "desc" },
    select: { id: true, path: true, alt: true, credit: true, width: true, height: true },
  });
}

export async function uploadLibraryPhoto(form: FormData) {
  await requireAdmin();
  const upload = uploadedFile(form);
  if (!upload) throw new MediaInputError("missing");
  return persistPhoto(upload, form);
}

export async function resolveMedia(form: FormData): Promise<string> {
  await requireAdmin();
  const upload = uploadedFile(form);
  if (upload) return (await persistPhoto(upload, form)).id;

  const id = fieldText(form, "photoId");
  if (!id || id.length > 128) throw new MediaInputError("missing");
  const existing = await getDb().mediaAsset.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new MediaInputError("missing");
  return existing.id;
}

export async function readUploadedMedia(key: string) {
  if (!fileKeyPattern.test(key)) return null;

  const publishedAt = { lte: new Date() };
  const asset = await getDb().mediaAsset.findFirst({
    where: { path: `/media/${key}` },
    select: {
      id: true,
      playerPortraits: { where: { publishedAt }, take: 1, select: { id: true } },
      racketImages: { where: { publishedAt }, take: 1, select: { id: true } },
      homepageHeroes: { where: { publishedAt }, take: 1, select: { id: true } },
      articleCovers: { where: { publishedAt }, take: 1, select: { id: true } },
      equipmentImages: { where: { publishedAt }, take: 1, select: { id: true } },
    },
  });
  if (!asset) return null;

  const uses = [asset.playerPortraits, asset.racketImages, asset.homepageHeroes, asset.articleCovers, asset.equipmentImages];
  const published = uses.some((records) => records.length > 0);
  if (!published && !(await hasAdminSession())) return null;

  try {
    // Uploaded files live in the runtime media directory, outside the build bundle.
    const filename = join(/* turbopackIgnore: true */ mediaDirectory(), key);
    return { bytes: new Uint8Array(await readFile(/* turbopackIgnore: true */ filename)), published };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
