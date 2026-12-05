// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API_BASE =
  process.env.SHIFTERY_API_BASE_URL ||
  process.env.NEXT_PUBLIC_RUST_API_URL ||
  "https://shifteryadak.ir";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const product = (searchParams.get("product") || "").trim();
  if (!product) {
    return NextResponse.json({ ok: false, error: "product_required", reviews: [], aggregate: { count: 0, average: 0, distribution: {} } }, { status: 400 });
  }
  try {
    const res = await fetch(`${API_BASE}/api/v1/catalog/products/${encodeURIComponent(product)}/reviews`, {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) {
      return NextResponse.json({ ok: true, reviews: [], aggregate: { count: 0, average: 0, distribution: {} } }, { status: 200 });
    }
    return NextResponse.json(data, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: true, reviews: [], aggregate: { count: 0, average: 0, distribution: {} } }, { status: 200 });
  }
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const product = (searchParams.get("product") || "").trim();
  if (!product) {
    return NextResponse.json({ ok: false, error: "product_required" }, { status: 400 });
  }
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
    }
    const res = await fetch(`${API_BASE}/api/v1/catalog/products/${encodeURIComponent(product)}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { ok: false, error: "submit_failed" }, { status: res.status });
  } catch {
    return NextResponse.json({ ok: false, error: "submit_failed" }, { status: 502 });
  }
}