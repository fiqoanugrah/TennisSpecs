import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: fileURLToPath(new URL(".", import.meta.url)) },
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  async headers() {
    const noIndex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    return [
      ...(process.env.TENNISSPECS_INDEXABLE === "1" ? [] : [{ source: "/:path*", headers: [noIndex] }]),
      { source: "/admin/:path*", headers: [noIndex, { key: "Cache-Control", value: "private, no-store" }] },
      { source: "/search", headers: [noIndex] },
      { source: "/media/:path*", headers: [noIndex] },
      { source: "/api/:path*", headers: [noIndex] },
    ];
  },
};

export default nextConfig;
