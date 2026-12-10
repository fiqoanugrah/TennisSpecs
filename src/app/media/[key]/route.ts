import { readUploadedMedia } from "@/server/admin-media";

type MediaRoute = { params: Promise<{ key: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: MediaRoute) {
  const { key } = await params;
  const media = await readUploadedMedia(key);
  if (!media) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

  return new Response(media.bytes, {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(media.bytes.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": media.published ? "public, max-age=0, must-revalidate" : "private, no-store",
    },
  });
}
