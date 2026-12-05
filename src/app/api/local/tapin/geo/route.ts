// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API_BASE =
  process.env.SHIFTERY_API_BASE_URL ||
  process.env.NEXT_PUBLIC_RUST_API_URL ||
  "http://127.0.0.1:8787";

export async function GET() {
  try {
    const res = await fetch(`${API_BASE}/api/v1/tapin/geo`, {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      return NextResponse.json({ ok: false, provinces: [] }, { status: 502 });
    }
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return NextResponse.json({ ok: false, provinces: [] }, { status: 502 });
  }
}