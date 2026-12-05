// Author: @mabae / ahura
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "http://127.0.0.1:8787";
const PUBLIC_SITE_ORIGIN = "https://shifteryadak.ir";
const ORDER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function redirectResult(request: NextRequest, status: "not-completed" | "checking", orderId?: string) {
  const destination = new URL("/payment-result", PUBLIC_SITE_ORIGIN);
  destination.searchParams.set("status", status);
  if (orderId && ORDER_ID_PATTERN.test(orderId)) destination.searchParams.set("orderId", orderId);
  return NextResponse.redirect(destination, 303);
}

function readString(value: FormDataEntryValue | string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

async function processCallback(request: NextRequest, values: FormData | URLSearchParams) {
  const state = readString(values.get("State") ?? values.get("state"));
  const resNum = readString(values.get("ResNum") ?? values.get("resNum"));
  const refNum = readString(values.get("RefNum") ?? values.get("refNum"));
  const status = readString(values.get("Status") ?? values.get("status"));
  if (!ORDER_ID_PATTERN.test(resNum)) return redirectResult(request, "checking");
  if (!state) return redirectResult(request, "checking", resNum);
  if (state.toUpperCase() !== "OK") {
    try {
      const response = await fetch(`${LOCAL_RUST_API}/api/v1/gateways/saman/callbacks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resNum, refNum, state, status }),
        cache: "no-store",
        signal: AbortSignal.timeout(16_000),
      });
      const result: unknown = await response.json().catch(() => null);
      if (
        response.ok && result && typeof result === "object" &&
        "finalized" in result && result.finalized === true &&
        "orderStatus" in result && ["failed", "cancelled"].includes(String(result.orderStatus))
      ) {
        const finalOrderId = "orderId" in result && typeof result.orderId === "string"
          ? result.orderId
          : resNum;
        if (ORDER_ID_PATTERN.test(finalOrderId)) {
          return NextResponse.redirect(
            new URL(`/order-confirmation/${encodeURIComponent(finalOrderId)}`, PUBLIC_SITE_ORIGIN),
            303,
          );
        }
      }
      return redirectResult(request, "checking", resNum);
    } catch {
      return redirectResult(request, "checking", resNum);
    }
  }
  if (!refNum || refNum.length > 128) return redirectResult(request, "checking", resNum);

  const amountRaw = readString(values.get("Amount") ?? values.get("amountRial"));
  const amountRial = /^\d{1,15}$/.test(amountRaw) ? Number(amountRaw) : undefined;
  const traceNo = readString(values.get("TraceNo") ?? values.get("traceNo"));
  const rrn = readString(values.get("RRN") ?? values.get("rrn"));

  try {
    const response = await fetch(`${LOCAL_RUST_API}/api/v1/gateways/saman/callbacks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resNum, refNum, state, status, amountRial, traceNo, rrn }),
      cache: "no-store",
      signal: AbortSignal.timeout(16_000),
    });
    const result: unknown = await response.json().catch(() => null);
    if (
      response.ok && result && typeof result === "object" &&
      "verified" in result && result.verified === true &&
      "orderStatus" in result && ["processing", "completed"].includes(String(result.orderStatus))
    ) {
      const confirmedOrderId = "orderId" in result && typeof result.orderId === "string"
        ? result.orderId
        : resNum;
      if (ORDER_ID_PATTERN.test(confirmedOrderId)) {
        return NextResponse.redirect(
          new URL(`/order-confirmation/${encodeURIComponent(confirmedOrderId)}`, PUBLIC_SITE_ORIGIN),
          303,
        );
      }
    }
    return redirectResult(request, "checking", resNum);
  } catch {
    return redirectResult(request, "checking", resNum);
  }
}

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirectResult(request, "checking");
  }
  return processCallback(request, form);
}

export async function GET(request: NextRequest) {
  return processCallback(request, request.nextUrl.searchParams);
}
