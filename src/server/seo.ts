import "server-only";
import type { Metadata } from "next";

export function publicOrigin() {
  if (process.env.TENNISSPECS_INDEXABLE !== "1") return undefined;
  try {
    const url = new URL(process.env.TENNISSPECS_SITE_URL ?? "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return undefined;
    if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function pageMetadata({ title, description, path, isDemo = false }: {
  title: string; description: string; path: string; isDemo?: boolean;
}): Metadata {
  const origin = publicOrigin();
  const index = Boolean(origin && !isDemo);
  const url = origin ? new URL(path, origin).href : undefined;
  return {
    title, description,
    robots: { index, follow: index },
    alternates: url ? { canonical: url } : undefined,
    openGraph: { title, description, url, siteName: "TennisSpecs", locale: "id_ID", type: "website" },
  };
}
