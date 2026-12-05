// Author: @mabae / ahura
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const API_BASE =
  process.env.SHIFTERY_API_BASE_URL ||
  process.env.NEXT_PUBLIC_RUST_API_URL ||
  "http://127.0.0.1:8787";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("order_id") ?? "";
  const phone = url.searchParams.get("phone") ?? "";
  if (!orderId || !phone) {
    return NextResponse.json({ error: "missing_params" }, { status: 400 });
  }
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/tapin/tracking?order_id=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(phone)}`,
      { cache: "no-store", signal: AbortSignal.timeout(15000) },
    );
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { error: "tapin_unavailable" }, { status: res.status });
  } catch {
    return NextResponse.json({ error: "tapin_unavailable" }, { status: 502 });
  }
}