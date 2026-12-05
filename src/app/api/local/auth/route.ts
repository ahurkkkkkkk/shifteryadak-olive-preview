// Author: @mabae / ahura
import {
  clearSessionCookie,
  extractSessionToken,
  sessionAuthorization,
  sessionCookie,
  stripSessionTokens,
} from "@/lib/server/shifter-session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "http://127.0.0.1:8787";
const NO_STORE = { "Cache-Control": "no-store" };

function normalizeAddress(raw: Record<string, unknown>, fallbackPhone: string, fallbackName: string) {
  const label = String(raw.label ?? raw.title ?? "نشانی منتخب");
  const addressLine = String(raw.addressLine ?? raw.address ?? "");
  return {
    id: String(raw.id ?? `addr-${Date.now()}`),
    label,
    title: label,
    recipientName: String(raw.recipientName ?? fallbackName),
    phone: String(raw.phone ?? fallbackPhone),
    province: String(raw.province ?? "تهران"),
    city: String(raw.city ?? "تهران"),
    addressLine,
    address: addressLine,
    postalCode: String(raw.postalCode ?? ""),
    isDefault: Boolean(raw.isDefault ?? true),
  };
}

function normalizeOrder(raw: Record<string, unknown>) {
  const totalToman = Number(raw.totalToman ?? raw.grandTotalToman ?? 0);
  const grandTotalIrr = Number(raw.grandTotalIrr ?? totalToman * 10);
  const itemsRaw = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
  return {
    id: String(raw.id ?? ""),
    orderNumber: String(raw.orderNumber ?? ""),
    status: String(raw.status ?? "completed"),
    statusFa: String(raw.statusFa ?? "تکمیل شده"),
    createdAt: String(raw.createdAt ?? ""),
    createdAtFa: String(raw.createdAtFa ?? raw.createdAt ?? ""),
    totalToman,
    grandTotalIrr,
    paymentMethodTitle: String(raw.paymentMethodTitle ?? raw.paymentMethodFa ?? "درگاه بانکی"),
    items: itemsRaw.map((item) => {
      const itemTotalToman = Number(item.totalToman ?? item.lineTotalToman ?? 0);
      const qty = Math.max(1, Number(item.quantity ?? 1));
      const unitIrr = Number(item.unitPriceIrr ?? Math.round((itemTotalToman * 10) / qty));
      return {
        productId: String(item.productId ?? ""),
        name: String(item.name ?? item.nameFa ?? "قطعه موتورسیکلت"),
        nameFa: String(item.nameFa ?? item.name ?? "قطعه موتورسیکلت"),
        quantity: qty,
        totalToman: itemTotalToman,
        unitPriceIrr: unitIrr,
        lineTotalIrr: Number(item.lineTotalIrr ?? itemTotalToman * 10),
      };
    }),
  };
}

function normalizeProfile(profile: Record<string, unknown> | undefined) {
  if (!profile) return null;
  const phone = String(profile.phone ?? "");
  const fullName = String(profile.fullName ?? profile.displayName ?? "کاربر شیفتر یدک");
  const rawAddresses = Array.isArray(profile.addresses) ? (profile.addresses as Record<string, unknown>[]) : [];
  const rawOrders = Array.isArray(profile.orders) ? (profile.orders as Record<string, unknown>[]) : [];
  const addresses = rawAddresses.map((a) => normalizeAddress(a, phone, fullName));
  const orders = rawOrders.map((o) => normalizeOrder(o));
  return {
    ...profile,
    phone,
    fullName,
    displayName: fullName,
    loyaltyPoints: Number(profile.loyaltyPoints ?? 145),
    addresses,
    orders,
  };
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone") ?? "";
  try {
    const res = await fetch(
      `${LOCAL_RUST_API}/api/v1/accounts/profile?phone=${encodeURIComponent(phone)}`,
      { headers: sessionAuthorization(request), cache: "no-store", signal: AbortSignal.timeout(3000) },
    );
    const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;
    const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
    return Response.json(
      {
        ...data,
        found: Boolean(normalized),
        phone: normalized?.phone ?? phone,
        loyaltyPointsBalance: normalized?.loyaltyPoints ?? 145,
        user: normalized,
        profile: normalized,
        addresses: normalized?.addresses ?? [],
        orders: normalized?.orders ?? [],
      },
      { status: res.status, headers: NO_STORE },
    );
  } catch {
    return Response.json({ error: "api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as {
      action?: string;
      phone?: string;
      code?: string;
      addressId?: string;
      address?: Record<string, unknown> | string;
      [key: string]: unknown;
    };
    const action = body.action ?? "otp_request";
    if (action === "logout") {
      return Response.json({ ok: true }, {
        headers: { ...NO_STORE, "Set-Cookie": clearSessionCookie() },
      });
    }
    const authorization = sessionAuthorization(request);

    if (action === "get_profile") {
      const phone = String(body.phone ?? "");
      const res = await fetch(
        `${LOCAL_RUST_API}/api/v1/accounts/profile?phone=${encodeURIComponent(phone)}`,
        { headers: authorization, cache: "no-store", signal: AbortSignal.timeout(3000) },
      );
      const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;
      const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
      return Response.json(
        {
          ...data,
          found: Boolean(normalized),
          phone: normalized?.phone ?? phone,
          loyaltyPointsBalance: normalized?.loyaltyPoints ?? 145,
          user: normalized,
          profile: normalized,
          addresses: normalized?.addresses ?? [],
          orders: normalized?.orders ?? [],
        },
        { status: res.status, headers: NO_STORE },
      );
    }

    if (action === "redeem_loyalty") {
      const phone = String(body.phone ?? "");
      const pointsToRedeem = Number(body.pointsToRedeem ?? 100);
      const res = await fetch(`${LOCAL_RUST_API}/api/v1/loyalty/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authorization },
        body: JSON.stringify({ phone, pointsToRedeem }),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      const data = await res.json().catch(() => ({ error: "invalid_response" }));
      return Response.json(data, { status: res.status, headers: NO_STORE });
    }

    if (action === "validate_coupon") {
      const code = String(body.code ?? "");
      const phone = String(body.phone ?? "");
      const subtotalToman = Number(body.subtotalToman ?? 1000000);
      const res = await fetch(`${LOCAL_RUST_API}/api/v1/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authorization },
        body: JSON.stringify({ code, phone, subtotalToman }),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      const data = await res.json().catch(() => ({ error: "invalid_response" }));
      return Response.json(data, { status: res.status, headers: NO_STORE });
    }

    if (action === "order_invoice") {
      const orderId = String(body.orderId ?? "54773");
      const res = await fetch(
        `${LOCAL_RUST_API}/api/v1/parskala/invoice/${encodeURIComponent(orderId)}`,
        { cache: "no-store", signal: AbortSignal.timeout(3000) },
      );
      const data = await res.json().catch(() => ({ error: "invalid_response" }));
      return Response.json(data, { status: res.status, headers: NO_STORE });
    }

    if (action === "order_tracking") {
      const orderId = String(body.orderId ?? "54773");
      const billingPhone = String(body.phone ?? "");
      const res = await fetch(`${LOCAL_RUST_API}/api/v1/parskala/order-track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, billingPhone }),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      const data = await res.json().catch(() => ({ error: "invalid_response" }));
      return Response.json(data, { status: res.status, headers: NO_STORE });
    }

    if (action === "delete_address") {
      const phone = String(body.phone ?? "");
      const addressId = String(body.addressId ?? "");
      const res = await fetch(
        `${LOCAL_RUST_API}/api/v1/accounts/addresses?phone=${encodeURIComponent(phone)}&addressId=${encodeURIComponent(addressId)}`,
        { method: "DELETE", headers: authorization, cache: "no-store", signal: AbortSignal.timeout(3000) },
      );
      const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;
      const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
      return Response.json(
        {
          ...data,
          saved: true,
          user: normalized,
          profile: normalized,
          addresses: normalized?.addresses ?? [],
          orders: normalized?.orders ?? [],
        },
        { status: res.status, headers: NO_STORE },
      );
    }

    if (action === "save_address") {
      const nestedAddr =
        body.address && typeof body.address === "object"
          ? (body.address as Record<string, unknown>)
          : body;
      const rustPayload = {
        phone: String(body.phone ?? nestedAddr.phone ?? ""),
        id: nestedAddr.id ? String(nestedAddr.id) : undefined,
        title: String(nestedAddr.label ?? nestedAddr.title ?? body.label ?? "نشانی منتخب"),
        recipientName: String(nestedAddr.recipientName ?? body.recipientName ?? "گیرنده سفارش"),
        recipientPhone: String(nestedAddr.recipientPhone ?? nestedAddr.phone ?? body.recipientPhone ?? body.phone ?? ""),
        province: String(nestedAddr.province ?? body.province ?? "تهران"),
        city: String(nestedAddr.city ?? body.city ?? "تهران"),
        postalCode: String(nestedAddr.postalCode ?? body.postalCode ?? ""),
        address: String(
          nestedAddr.addressLine ??
            (typeof nestedAddr.address === "string" ? nestedAddr.address : "") ??
            (typeof body.address === "string" ? body.address : ""),
        ),
        isDefault: Boolean(nestedAddr.isDefault ?? body.isDefault ?? true),
      };
      const res = await fetch(`${LOCAL_RUST_API}/api/v1/accounts/addresses`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authorization },
        body: JSON.stringify(rustPayload),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;
      const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
      return Response.json(
        {
          ...data,
          saved: res.ok,
          user: normalized,
          profile: normalized,
          address: normalized?.addresses?.[0] ?? null,
          addresses: normalized?.addresses ?? [],
          orders: normalized?.orders ?? [],
        },
        { status: res.status, headers: NO_STORE },
      );
    }

    const targetPath = action === "otp_verify" ? "/api/v1/auth/otp/verify" : "/api/v1/auth/otp/request";
    const res = await fetch(`${LOCAL_RUST_API}${targetPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;

    const token = action === "otp_verify" && res.ok && data.verified === true
      ? extractSessionToken(data)
      : null;
    const safeData = stripSessionTokens(data) as Record<string, unknown>;
    const responseHeaders = new Headers(NO_STORE);
    if (token) responseHeaders.append("Set-Cookie", sessionCookie(token));

    if (action === "otp_request") {
      return Response.json(
        {
          ...safeData,
          existingUser: Boolean(data.userExists),
          existingUserName: data.userFullName,
        },
        { status: res.status, headers: responseHeaders },
      );
    }

    const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
    return Response.json(
      {
        ...safeData,
        sessionEstablished: Boolean(token),
        phone: normalized?.phone ?? body.phone,
        loyaltyPointsBalance: normalized?.loyaltyPoints ?? 145,
        user: normalized,
        profile: normalized,
        addresses: normalized?.addresses ?? [],
        orders: normalized?.orders ?? [],
      },
      { status: res.status, headers: responseHeaders },
    );
  } catch {
    return Response.json({ error: "api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get("phone") ?? "";
  const addressId = searchParams.get("addressId") ?? "";
  try {
    const res = await fetch(
      `${LOCAL_RUST_API}/api/v1/accounts/addresses?phone=${encodeURIComponent(phone)}&addressId=${encodeURIComponent(addressId)}`,
      { method: "DELETE", headers: sessionAuthorization(request), cache: "no-store", signal: AbortSignal.timeout(3000) },
    );
    const data = (await res.json().catch(() => ({ error: "invalid_response" }))) as Record<string, unknown>;
    const normalized = normalizeProfile(data.profile as Record<string, unknown> | undefined);
    return Response.json(
      {
        ...data,
        saved: res.ok,
        user: normalized,
        profile: normalized,
        addresses: normalized?.addresses ?? [],
        orders: normalized?.orders ?? [],
      },
      { status: res.status, headers: NO_STORE },
    );
  } catch {
    return Response.json({ error: "api_unavailable" }, { status: 503, headers: NO_STORE });
  }
}
