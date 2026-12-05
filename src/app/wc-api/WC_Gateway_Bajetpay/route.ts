// Author: @mabae / ahura
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function callbackUrl(request: NextRequest) {
  return new URL(`/api/gateways/bajetpay/callback${request.nextUrl.search}`, "https://shifteryadak.ir");
}

export async function GET(request: NextRequest) {
  return NextResponse.redirect(callbackUrl(request), { status: 307 });
}

export async function POST(request: NextRequest) {
  const response = await fetch("https://shifteryadak.ir/api/gateways/bajetpay/callback", {
    method: "POST",
    headers: { "Content-Type": request.headers.get("content-type") ?? "application/json" },
    body: await request.text(),
    cache: "no-store",
  }).catch(() => null);
  if (!response) return NextResponse.json({ error: "gateway_callback_unavailable", verified: false }, { status: 503 });
  const body = await response.text();
  return new NextResponse(body, { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" } });
}
