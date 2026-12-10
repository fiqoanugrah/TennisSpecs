import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

const cookieName = "tennisspecs_editor";
const maxAge = 60 * 60 * 8;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
let attempts = { count: 0, until: 0 };

function getPassword() {
  const password = process.env.TENNISSPECS_ADMIN_PASSWORD;
  return password && password.length >= 16 ? password : undefined;
}

export function isAdminConfigured() {
  return Boolean(getPassword());
}

function sessionKey(token: string, password: string) {
  return createHmac("sha256", password).update(token).digest("hex");
}

async function browserCookieOptions() {
  const host = (await headers()).get("host") ?? "";
  const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  return {
    path: "/",
    httpOnly: true,
    secure: !(loopback && process.env.TENNISSPECS_ADMIN_LOCAL_HTTP === "1"),
    sameSite: "strict" as const,
  };
}

export async function hasAdminSession() {
  const password = getPassword();
  const token = (await cookies()).get(cookieName)?.value;
  if (!password || !token || !tokenPattern.test(token)) return false;

  const session = await getDb().adminSession.findUnique({
    where: { tokenHash: sessionKey(token, password) },
    select: { expiresAt: true },
  });
  return Boolean(session && session.expiresAt > new Date());
}

export async function requireAdmin() {
  if (!(await hasAdminSession())) redirect("/admin/login");
}

export async function startAdminSession(submitted: string) {
  const password = getPassword();
  if (!password) return "disabled";

  const now = Date.now();
  if (attempts.until <= now) attempts = { count: 0, until: now + 60_000 };
  if (attempts.count >= 8) return "wait";

  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (submitted.length > 256 || !timingSafeEqual(hash(submitted), hash(password))) {
    attempts.count += 1;
    return "invalid";
  }
  attempts = { count: 0, until: 0 };

  await endAdminSession();
  const token = randomBytes(32).toString("base64url");
  await getDb().adminSession.create({ data: {
    tokenHash: sessionKey(token, password),
    expiresAt: new Date(now + maxAge * 1000),
  } });
  (await cookies()).set(cookieName, token, { ...await browserCookieOptions(), maxAge });
  return "ok";
}

export async function endAdminSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  const password = getPassword();
  if (password && token && tokenPattern.test(token)) {
    await getDb().adminSession.deleteMany({ where: { tokenHash: sessionKey(token, password) } });
  }
  jar.set(cookieName, "", { ...await browserCookieOptions(), maxAge: 0 });
}
