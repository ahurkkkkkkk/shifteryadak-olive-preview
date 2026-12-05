// Author: @mabae / ahura
import { sessionAuthorization } from "@/lib/server/shifter-session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RUST_CART = "http://127.0.0.1:8787/api/v1/cart";
const NO_STORE = { "Cache-Control": "no-store" };

async function fetchWithRetry(url: string, init: RequestInit, attempts = 3): Promise<Response> {
  let lastError: unknown = null;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(6000) });
      // Retry only on gateway/server errors (e.g. brief API restart), not on 4xx.
      if (res.status >= 500 && i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 700 * (i + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastError ?? new Error("cart_fetch_failed");
}

export async function GET(request: Request): Promise<Response> {
  const authorization = sessionAuthorization(request);
  if (!authorization.Authorization) {
    return Response.json({ ok: false, authenticated: false, lines: [], savedForLater: [] }, { headers: NO_STORE });
  }
  try {
    const res = await fetchWithRetry(RUST_CART, { method: "GET", headers: authorization, cache: "no-store" });
    if (res.status === 401) {
      return Response.json({ ok: false, authenticated: false, lines: [], savedForLater: [] }, { headers: NO_STORE });
    }
    const data = await res.json().catch(() => ({ ok: false, lines: [], savedForLater: [] }));
    return Response.json({ ...data, authenticated: res.ok }, { status: res.status, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, authenticated: true, error: "api_unavailable", lines: [], savedForLater: [] }, { status: 503, headers: NO_STORE });
  }
}

export async function PUT(request: Request): Promise<Response> {
  const authorization = sessionAuthorization(request);
  if (!authorization.Authorization) {
    return Response.json({ ok: false, authenticated: false }, { status: 401, headers: NO_STORE });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400, headers: NO_STORE });
  }
  try {
    const res = await fetchWithRetry(RUST_CART, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authorization },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (res.status === 401) {
      return Response.json({ ok: false, authenticated: false }, { status: 401, headers: NO_STORE });
    }
    const data = await res.json().catch(() => ({ ok: false }));
    return Response.json(data, { status: res.status, headers: NO_STORE });
  } catch {
    return Response.json({ ok: false, error: "api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}