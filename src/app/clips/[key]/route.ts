import { Readable } from "node:stream";
import { openReadableStrokeClip } from "@/server/stroke-clips";

type ClipRoute = { params: Promise<{ key: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

function singleByteRange(value: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if (!match || (!match[1] && !match[2])) return null;

  if (match[1] === "") {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength < 1) return null;
    return { start: Math.max(0, size - suffixLength), end: size - 1 };
  }

  const start = Number(match[1]);
  const lastByte = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(lastByte) || start >= size || lastByte < start) {
    return null;
  }
  return { start, end: Math.min(lastByte, size - 1) };
}

async function respond(request: Request, { params }: ClipRoute, head: boolean) {
  const { key } = await params;
  const clip = await openReadableStrokeClip(key);
  if (!clip) return new Response(null, { status: 404, headers: responseHeaders });

  const { handle, size } = clip;
  const headers = new Headers({
    ...responseHeaders,
    "Accept-Ranges": "bytes",
    "Content-Type": "video/mp4",
    "Content-Length": String(size),
  });

  if (head) {
    await handle.close();
    return new Response(null, { headers });
  }

  const rangeHeader = request.headers.get("range");
  const range = rangeHeader ? singleByteRange(rangeHeader, size) : null;
  if (rangeHeader && !range) {
    await handle.close();
    headers.set("Content-Length", "0");
    headers.set("Content-Range", "bytes */" + size);
    return new Response(null, { status: 416, headers });
  }
  if (range) {
    headers.set("Content-Length", String(range.end - range.start + 1));
    headers.set("Content-Range", "bytes " + range.start + "-" + range.end + "/" + size);
  }

  const stream = handle.createReadStream(range ?? {});
  return new Response(Readable.toWeb(stream) as ReadableStream, { status: range ? 206 : 200, headers });
}

export function GET(request: Request, context: ClipRoute) {
  return respond(request, context, false);
}

export function HEAD(request: Request, context: ClipRoute) {
  return respond(request, context, true);
}
