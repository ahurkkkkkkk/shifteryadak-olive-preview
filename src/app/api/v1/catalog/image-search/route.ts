// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RUST_IMAGE_SEARCH = "https://shifteryadak.ir/api/v1/catalog/image-search";
const MAX_REQUEST_BYTES = 18 * 1024 * 1024;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "image_too_large", matches: [] }, { status: 413 });
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ error: "invalid_request", matches: [] }, { status: 400 });
  }
  if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "image_too_large", matches: [] }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json", matches: [] }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_request", matches: [] }, { status: 400 });
  }
  const imageBase64 = (body as { imageBase64?: unknown }).imageBase64;
  if (typeof imageBase64 !== "string" || imageBase64.length < 128) {
    return NextResponse.json({ error: "image_required", matches: [] }, { status: 400 });
  }

  // The Rust API can be briefly unavailable during a service restart. Retry
  // with backoff so a short restart window does not surface as a failed search.
  const backoffsMs = [600, 1200, 2000, 3000, 4500, 6000];
  let lastStatus = 503;
  for (let attempt = 0; attempt <= backoffsMs.length; attempt++) {
    try {
      const upstream = await fetch(RUST_IMAGE_SEARCH, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: raw,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      if (upstream.status >= 500 && attempt < backoffsMs.length) {
        lastStatus = upstream.status;
        await new Promise((r) => setTimeout(r, backoffsMs[attempt]));
        continue;
      }
      const payload = await upstream.json().catch(() => ({ error: "invalid_search_response", matches: [] }));
      return NextResponse.json(payload, {
        status: upstream.status,
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    } catch {
      if (attempt < backoffsMs.length) {
        await new Promise((r) => setTimeout(r, backoffsMs[attempt]));
        continue;
      }
    }
  }
  return NextResponse.json(
    { error: "image_search_unavailable", message: "سرویس جستجوی تصویری موقتاً در دسترس نیست", matches: [] },
    { status: lastStatus, headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
