"use server";

import { redirect } from "next/navigation";
import { endAdminSession, startAdminSession } from "@/server/admin-auth";

export async function login(data: FormData) {
  const password = data.get("password");
  const result = await startAdminSession(typeof password === "string" ? password : "");
  if (result === "ok") redirect("/admin");
  redirect(`/admin/login?status=${result}`);
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}
