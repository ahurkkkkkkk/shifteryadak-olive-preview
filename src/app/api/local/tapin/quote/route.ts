// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API_BASE =
  process.env.SHIFTERY_API_BASE_URL ||
  process.env.NEXT_PUBLIC_RUST_API_URL ||
  "http://127.0.0.1:8787";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ source: "fallback", error: "invalid_body" }, { status: 400 });
    }
    const res = await fetch(`${API_BASE}/api/v1/tapin/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      return NextResponse.json({ source: "fallback", error: data?.error ?? "tapin_unavailable" }, { status: 200 });
    }
    return NextResponse.json(data, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ source: "fallback", error: "tapin_unavailable" }, { status: 200 });
  }
}