// Author: @mabae / ahura
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "http://127.0.0.1:8787";

export async function GET(request: Request): Promise<Response> {
  const input = new URL(request.url);
  const subtotal = Number(input.searchParams.get("subtotal_toman") ?? 0);
  const zone = input.searchParams.get("zone") === "tehran" ? "tehran" : "country";
  const shippingClass = input.searchParams.get("shipping_class") === "flop" ? "flop" : "";
  if (!Number.isSafeInteger(subtotal) || subtotal < 0 || subtotal > 1_000_000_000_000) {
    return Response.json({ error: "invalid_subtotal" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const query = new URLSearchParams({ subtotal_toman: String(subtotal), zone });
    if (shippingClass) query.set("shipping_class", shippingClass);
    const upstream = await fetch(`${LOCAL_RUST_API}/api/v1/shipping/quote?${query}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(1800),
    });
    const payload = await upstream.json().catch(() => ({ error: "invalid_shipping_response" }));
    return Response.json(payload, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "shipping_quote_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
