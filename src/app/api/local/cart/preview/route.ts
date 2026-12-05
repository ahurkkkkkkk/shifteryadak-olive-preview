// Author: @mabae / ahura
import type { CartPreviewRequest, CartPreviewResponse } from "@shiftery/contracts";

// The browser talks to this same-origin handler. The handler can only forward
// synthetic cart previews to the fixed loopback Rust API; it has no environment
// override and never accepts or forwards credentials.
const LOCAL_RUST_API = "https://shifteryadak.ir";
const NO_STORE = { "Cache-Control": "no-store" };

function isCartPreviewRequest(value: unknown): value is CartPreviewRequest {
  if (!value || typeof value !== "object" || !Array.isArray((value as { items?: unknown }).items)) {
    return false;
  }
  const items = (value as { items: unknown[] }).items;
  return items.length <= 40 && items.every((item) => {
    if (!item || typeof item !== "object") return false;
    const line = item as { productId?: unknown; quantity?: unknown };
    return typeof line.productId === "string"
      && line.productId.length > 0
      && line.productId.length <= 128
      && Number.isInteger(line.quantity)
      && Number(line.quantity) >= 1
      && Number(line.quantity) <= 999;
  });
}

export async function POST(request: Request): Promise<Response> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) {
    return Response.json({ error: "cart_request_too_large" }, { status: 413, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: NO_STORE });
  }

  if (!isCartPreviewRequest(body)) {
    return Response.json({ error: "invalid_cart_request" }, { status: 400, headers: NO_STORE });
  }

  const rustBody = {
    items: body.items.map(({ productId, quantity }) => ({ product_id: productId, quantity })),
  };

  try {
    const response = await fetch(LOCAL_RUST_API + "/api/v1/cart/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rustBody),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const payload = await response.json().catch(() => ({ error: "invalid_rust_response" }));
    return Response.json(payload as CartPreviewResponse, {
      status: response.status,
      headers: NO_STORE,
    });
  } catch {
    return Response.json(
      { error: "rust_api_unavailable", mode: "synthetic-demo" },
      { status: 503, headers: NO_STORE },
    );
  }
}
