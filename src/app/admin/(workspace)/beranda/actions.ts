"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-auth";
import { MediaInputError, resolveMedia } from "@/server/admin-media";
import { publishHomeEditor, saveHomeEditor } from "./home-draft";

const homePath = "/admin/beranda";
const crop = z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(0).max(100));
const draftFields = z.object({
  eyebrow: z.string().trim().min(1).max(80),
  headlinePrimary: z.string().trim().min(1).max(64),
  headlineSecondary: z.string().trim().min(1).max(64),
  description: z.string().trim().min(1).max(320),
  featuredPlayerId: z.string().trim().max(80),
  featuredRacketId: z.string().trim().max(80),
  heroDesktopX: crop, heroDesktopY: crop, heroMobileX: crop, heroMobileY: crop,
});

function result(status: string): never {
  redirect(`${homePath}?status=${status}`);
}

export async function saveHomeDraft(form: FormData) {
  await requireAdmin();

  const input = draftFields.safeParse({
    eyebrow: form.get("eyebrow"),
    headlinePrimary: form.get("headlinePrimary"),
    headlineSecondary: form.get("headlineSecondary"),
    description: form.get("description"),
    featuredPlayerId: form.get("featuredPlayerId"),
    featuredRacketId: form.get("featuredRacketId"),
    heroDesktopX: form.get("heroDesktopX"), heroDesktopY: form.get("heroDesktopY"),
    heroMobileX: form.get("heroMobileX"), heroMobileY: form.get("heroMobileY"),
  });
  if (!input.success) result("invalid");

  let saved: boolean;
  try {
    const heroId = await resolveMedia(form);
    saved = await saveHomeEditor(input.data, heroId);
  } catch (error) {
    if (error instanceof MediaInputError) {
      const query = new URLSearchParams({ status: "media", detail: error.message });
      redirect(`${homePath}?${query.toString()}`);
    }
    result("failed");
  }
  if (!saved) result("invalid");
  revalidatePath(homePath);
  result("draft");
}

export async function publishHomeDraft(form: FormData) {
  await requireAdmin();

  const token = z.string().regex(/^[0-9a-f]{64}$/).safeParse(form.get("fingerprint"));
  if (!token.success) result("stale");

  let published: boolean;
  try {
    published = await publishHomeEditor(token.data);
  } catch {
    result("failed");
  }
  if (!published) result("stale");
  revalidatePath("/");
  revalidatePath(homePath);
  result("published");
}
