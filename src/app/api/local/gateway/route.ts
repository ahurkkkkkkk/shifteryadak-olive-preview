// Author: @mabae / ahura
import { clearSessionCookie, sessionAuthorization } from "@/lib/server/shifter-session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "http://127.0.0.1:8787";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      action?: "initiate" | "callback";
      orderId?: string;
      gateway?: string;
      amountToman?: number;
      cellNumber?: string;
      token?: string;
      status?: string;
      state?: string;
      refNum?: string;
      resNum?: string;
      traceNo?: string;
      rrn?: string;
      securePan?: string;
    };

    const action = body.action ?? "initiate";
    const gateway = body.gateway ?? "saman-swi";

    if (action === "initiate") {
      if (!body.orderId || !/^[0-9a-f-]{36}$/i.test(body.orderId)) {
        return Response.json({ error: "invalid_order_id" }, { status: 400, headers: NO_STORE });
      }
      const orderResponse = await fetch(`${LOCAL_RUST_API}/api/v1/orders/${encodeURIComponent(body.orderId)}`, {
        headers: sessionAuthorization(request),
        cache: "no-store",
        signal: AbortSignal.timeout(3_000),
      });
      const orderPayload = await orderResponse.json().catch(() => ({}));
      const order = orderPayload && typeof orderPayload === "object" && "order" in orderPayload
        ? (orderPayload as { order?: Record<string, unknown> }).order
        : undefined;
      if (!orderResponse.ok || !order) {
        return Response.json({ error: "payable_order_not_found" }, { status: orderResponse.status || 503, headers: NO_STORE });
      }
      const createdAt = typeof order.createdAt === "string" ? Date.parse(order.createdAt) : NaN;
      const pending = order.status === "pending" ||
        (typeof order.status === "string" && order.status.includes("انتظار پرداخت"));
      if (!pending || !Number.isFinite(createdAt) || Date.now() >= createdAt + 30 * 60 * 1000) {
        return Response.json({ error: "order_payment_window_expired", message: "مهلت پرداخت این سفارش تمام شده است. لطفاً سفارش تازه ثبت کنید." }, { status: 410, headers: NO_STORE });
      }
    }

    if (action === "callback") {
      const amountRial = Math.max(0, Number(body.amountToman ?? 0) * 10);
      const res = await fetch(
        `${LOCAL_RUST_API}/api/v1/gateways/${encodeURIComponent(gateway)}/callbacks`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: body.orderId,
            token: body.token,
            refNum: body.refNum,
            resNum: body.resNum ?? body.orderId,
            state: body.state ?? (body.status === "OK" ? "OK" : "CanceledByUser"),
            status: body.status ?? "OK",
            amountRial,
            traceNo: body.traceNo,
            rrn: body.rrn,
            securePan: body.securePan,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(4000),
        },
      );
      const data = await res.json().catch(() => ({ error: "invalid_callback_response" }));
      return Response.json(data, { status: res.status, headers: NO_STORE });
    }

    // Default: initiate payment session (POST /api/v1/checkout)
    const res = await fetch(`${LOCAL_RUST_API}/api/v1/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...sessionAuthorization(request) },
      body: JSON.stringify({
        orderId: body.orderId,
        gateway,
        amountToman: Math.max(1000, Number(body.amountToman ?? 0)),
        cellNumber: body.cellNumber,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(35000),
    });
    const data = await res.json().catch(() => ({ error: "invalid_initiate_response" }));
    const headers = new Headers(NO_STORE);
    if (res.status === 401) headers.append("Set-Cookie", clearSessionCookie());
    return Response.json(data, { status: res.status, headers });
  } catch {
    return Response.json(
      { error: "gateway_service_unavailable" },
      { status: 503, headers: NO_STORE },
    );
  }
}
