// Author: @mabae / ahura
import type { DemoOrderCreateRequest, DemoOrderCreateResponse } from "@shiftery/contracts";
import { clearSessionCookie, sessionAuthorization } from "@/lib/server/shifter-session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "http://127.0.0.1:8787";
const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 12_000;
const RESERVATION_WINDOW_MS = 30 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: string[]) {
  return Object.keys(value).every((key) => allowed.includes(key));
}

function isOrderRequest(value: unknown): value is DemoOrderCreateRequest {
  if (!isRecord(value)) return false;
  if (value.buyerEmail !== undefined && (typeof value.buyerEmail !== "string" || value.buyerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.buyerEmail.trim()))) return false;
  if (typeof value.shippingMethodKey !== "string" || !value.shippingMethodKey.trim()) return false;
  if (typeof value.paymentMethodKey !== "string" || !value.paymentMethodKey.trim()) return false;
  if (!Array.isArray(value.items) || value.items.length < 1 || value.items.length > 40) return false;
  if (!value.items.every((item) => isRecord(item)
    && typeof item.productId === "string"
    && item.productId.length > 0
    && item.productId.length <= 128
    && Number.isInteger(item.quantity)
    && Number(item.quantity) >= 1
    && Number(item.quantity) <= 999)) return false;
  const delivery = value.delivery;
  if (!isRecord(delivery)) return false;
  return ["recipientName", "phone", "province", "city", "postalCode", "address"].every((key) =>
    typeof delivery[key] === "string" && (delivery[key] as string).length <= 320,
  );
}

function validIdempotencyKey(value: string | null): value is string {
  return !!value && value.length >= 16 && value.length <= 64 && /^[A-Za-z0-9_-]+$/.test(value);
}

function fromServerClock(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(fromServerClock);
  if (!isRecord(value)) return value;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) result[key] = fromServerClock(child);

  const createdAt = typeof result.createdAt === "string" ? Date.parse(result.createdAt) : NaN;
  const pending = result.status === "pending" ||
    (typeof result.status === "string" && result.status.includes("انتظار پرداخت"));
  if (pending && Number.isFinite(createdAt)) {
    const expiresAt = createdAt + RESERVATION_WINDOW_MS;
    result.createdAtMs = createdAt;
    result.reservationExpiresAtMs = expiresAt;
    result.reservationExpired = Date.now() >= expiresAt;
    if (result.reservationExpired) {
      result.status = "پرداخت ناموفق (مهلت پرداخت تمام شد)";
      result.stockReserved = false;
    }
  }
  return result;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const response = await fetch(LOCAL_RUST_API + "/api/v1/orders", {
      headers: sessionAuthorization(request),
      cache: "no-store",
      signal: AbortSignal.timeout(900),
    });
    const payload = await response.json().catch(() => ({ error: "invalid_rust_response" }));
    const headers = new Headers(NO_STORE);
    if (response.status === 401) headers.append("Set-Cookie", clearSessionCookie());
    return Response.json(fromServerClock(payload), { status: response.status, headers });
  } catch {
    return Response.json({ error: "rust_api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}

export async function POST(request: Request): Promise<Response> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "order_request_too_large" }, { status: 413, headers: NO_STORE });
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (!validIdempotencyKey(idempotencyKey)) {
    return Response.json({ error: "invalid_idempotency_key" }, { status: 400, headers: NO_STORE });
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: NO_STORE });
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return Response.json({ error: "order_request_too_large" }, { status: 413, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: NO_STORE });
  }
  if (!isOrderRequest(body)) {
    return Response.json({ error: "invalid_order_request" }, { status: 400, headers: NO_STORE });
  }

  try {
    const response = await fetch(LOCAL_RUST_API + "/api/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
        ...sessionAuthorization(request),
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    const payload = await response.json().catch(() => ({ error: "invalid_rust_response" }));
    const headers = new Headers(NO_STORE);
    if (response.status === 401) headers.append("Set-Cookie", clearSessionCookie());
    return Response.json(fromServerClock(payload) as DemoOrderCreateResponse, { status: response.status, headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return Response.json({
        error: "rust_api_timeout",
        message: "پاسخ سرویس محلی دیر رسید. دوباره تلاش کن؛ همان کلید یکتا از ثبت سفارش تکراری جلوگیری می‌کند.",
      }, { status: 504, headers: NO_STORE });
    }
    return Response.json({ error: "rust_api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
