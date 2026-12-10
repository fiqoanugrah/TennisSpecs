"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { strokeSignatureSchema, type StrokeSignature } from "@/lib/strokes/matching";
import { requireAdmin } from "@/server/admin-auth";
import {
  createStrokeClip,
  publishStrokeClip,
  StrokeClipInputError,
  withdrawStrokeClip,
} from "@/server/stroke-clips";

export type ClipDraftState = { error?: string };

const studioPath = "/admin/klip";
const maxBytes = 8 * 1024 * 1024;
const clipId = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const formFields = z.object({
  playerId: z.string().min(1),
  title: z.string().min(1),
  kind: z.enum(["FOREHAND", "BACKHAND"]).default("FOREHAND"),
  angle: z.enum(["SIDE", "REAR"]),
  hand: z.enum(["RIGHT", "LEFT"]),
  observedAt: z.string(),
  sourceUrl: z.string(),
  credit: z.string().min(1),
  rightsNote: z.string().min(1),
});

export async function saveClipDraft(
  _state: ClipDraftState,
  data: FormData,
): Promise<ClipDraftState> {
  await requireAdmin();
  const fields = formFields.safeParse(Object.fromEntries(data));
  if (!fields.success) return { error: "Lengkapi data wajib untuk menyimpan klip." };

  const video = data.get("video");
  const previewValue = data.get("preview");
  const preview = previewValue instanceof File && previewValue.size > 0 ? previewValue : null;
  if (!(video instanceof File) || video.size === 0) {
    return { error: "Pilih video utama MP4." };
  }
  if (video.size + (preview?.size ?? 0) > maxBytes) {
    return { error: "Total ukuran video dan pratinjau maksimal 8 MB." };
  }

  let signature: StrokeSignature | undefined;
  if (fields.data.kind === "FOREHAND") {
    const signatureJson = data.get("signature");
    if (typeof signatureJson !== "string" || signatureJson.length > 16_000) {
      return { error: "Analisis gerakan forehand sebelum menyimpan." };
    }

    let candidate: unknown;
    try {
      candidate = JSON.parse(signatureJson);
    } catch {
      return { error: "Analisis ulang gerakan forehand sebelum menyimpan." };
    }
    const parsed = strokeSignatureSchema.safeParse(candidate);
    if (!parsed.success || parsed.data.hand !== fields.data.hand) {
      return { error: "Analisis ulang gerakan sesuai tangan dominan yang dipilih." };
    }
    signature = parsed.data;
  }

  let id: string;
  try {
    id = await createStrokeClip({
      ...fields.data,
      observedAt: fields.data.observedAt || null,
      sourceUrl: fields.data.sourceUrl || null,
      video,
      preview,
      signature,
    });
  } catch (error) {
    return { error: error instanceof StrokeClipInputError
      ? error.message
      : "Klip belum tersimpan. Coba simpan kembali." };
  }

  revalidatePath(studioPath);
  redirect(`${studioPath}?status=draft#klip-${id}`);
}

export async function changeClipStatus(data: FormData) {
  await requireAdmin();
  const id = clipId.safeParse(data.get("id"));
  const intent = z.enum(["publish", "withdraw"]).safeParse(data.get("intent"));
  if (!id.success || !intent.success) redirect(`${studioPath}?status=error`);

  const updating = intent.data === "publish" ? publishStrokeClip : withdrawStrokeClip;
  try {
    await updating(id.data);
  } catch {
    redirect(`${studioPath}?status=error#klip-${id.data}`);
  }

  revalidatePath(studioPath);
  revalidatePath("/strokes");
  revalidatePath("/players/[slug]", "page");
  const status = intent.data === "publish" ? "published" : "withdrawn";
  redirect(`${studioPath}?status=${status}#klip-${id.data}`);
}
