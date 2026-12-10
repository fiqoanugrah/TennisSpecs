"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/admin-auth";
import { MediaInputError, uploadLibraryPhoto } from "@/server/admin-media";

export async function addMedia(form: FormData) {
  await requireAdmin();

  let result = "uploaded";
  try {
    await uploadLibraryPhoto(form);
    revalidatePath("/admin/media");
  } catch (error) {
    result = error instanceof MediaInputError ? error.code : "save";
  }

  redirect(`/admin/media?result=${result}`);
}
