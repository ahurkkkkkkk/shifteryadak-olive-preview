// Author: @mabae / ahura
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function processCallback(values: Record<string, unknown>) {
  // JetPay (Bajet) redirects to `returnUrl?id={referenceId}&orderId={orderId}&status=true|false`.
  // The transaction reference arrives in the `id` param; older builds only read
  // referenceId/ref/refNum and therefore never verified any payment. Accept `id` too.
  const referenceId = String(values.id ?? values.referenceId ?? values.reference_id ?? values.referenceNumber ?? values.reference_number ?? values.ref ?? values.refNum ?? "").trim();
  const orderId = String(values.orderId ?? values.order_id ?? values.resNum ?? values.res_num ?? "").trim();
  const providerStatus = String(values.status ?? "").trim().toLowerCase();
  if (!referenceId || referenceId.length > 128 || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ error: "invalid_gateway_callback", verified: false }, { status: 400 });
  }
  // Explicit buyer cancel / failed return from Bajet: do not attempt verification.
  if (providerStatus === "false" || providerStatus === "failed" || providerStatus === "cancelled" || providerStatus === "canceled") {
    const destination = new URL("/payment-result", "https://shifteryadak.ir");
    destination.searchParams.set("status", "not-completed");
    destination.searchParams.set("orderId", orderId);
    return NextResponse.redirect(destination, { status: 303 });
  }

  try {
    const upstream = await fetch("http://127.0.0.1:8787/api/v1/gateways/bajetpay/callbacks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, resNum: orderId, refNum: referenceId, state: "OK", status: "1" }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const payload = await upstream.json().catch(() => ({ verified: false }));
    const verified = upstream.ok && payload && typeof payload === "object" && (payload as { verified?: unknown }).verified === true;
    const finalized = upstream.ok && payload && typeof payload === "object" && (payload as { finalized?: unknown }).finalized === true;
    const orderStatus = payload && typeof payload === "object" ? String((payload as { orderStatus?: unknown }).orderStatus ?? "") : "";
    if ((verified && ["processing", "completed"].includes(orderStatus)) || (finalized && ["failed", "cancelled"].includes(orderStatus))) {
      return NextResponse.redirect(new URL(`/order-confirmation/${encodeURIComponent(orderId)}`, "https://shifteryadak.ir"), { status: 303 });
    }
    const destination = new URL("/payment-result", "https://shifteryadak.ir");
    destination.searchParams.set("status", "checking");
    destination.searchParams.set("orderId", orderId);
    return NextResponse.redirect(destination, { status: 303 });
  } catch {
    const destination = new URL("/payment-result", "https://shifteryadak.ir");
    destination.searchParams.set("status", "checking");
    destination.searchParams.set("orderId", orderId);
    return NextResponse.redirect(destination, { status: 303 });
  }
}

export async function GET(request: NextRequest) {
  const values = Object.fromEntries(request.nextUrl.searchParams.entries());
  return processCallback(values);
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  let body: unknown = {};
  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    body = form ? Object.fromEntries(form.entries()) : {};
  } else {
    body = await request.json().catch(() => ({}));
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_gateway_callback", verified: false }, { status: 400 });
  }
  const bodyValues = body as Record<string, unknown>;
  const queryValues = Object.fromEntries(request.nextUrl.searchParams.entries());
  return processCallback({ ...queryValues, ...bodyValues });
}
