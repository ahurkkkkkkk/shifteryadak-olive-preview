// Author: @mabae / ahura
// Tapin logistics client helpers (all calls go through our own API proxy;
// the Tapin token never reaches the browser).

export type TapinGeoCity = { code: number; title: string };
export type TapinGeoProvince = { code: number; title: string; cities: TapinGeoCity[] };

export type TapinQuoteMethod = {
  key: string;
  orderType: number;
  title: string;
  sla: string;
  chargeToman: number;
  totalWeight: number;
  source: "tapin";
};

export type TapinQuoteResult =
  | { source: "tapin"; methods: TapinQuoteMethod[] }
  | { source: "fallback"; error?: string };

export type TapinTracking = {
  orderId: string;
  storeStatus: string;
  registered: boolean;
  tapinOrderId?: number | null;
  barcode?: string;
  status?: number;
  statusLabel?: string;
  lastSync?: string | null;
  trackingUrl?: string | null;
};

let geoCache: TapinGeoProvince[] | null = null;

export async function fetchTapinGeo(): Promise<TapinGeoProvince[]> {
  if (geoCache) return geoCache;
  try {
    const res = await fetch("/api/local/tapin/geo", { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { provinces?: TapinGeoProvince[] };
    geoCache = Array.isArray(data.provinces) ? data.provinces : [];
    return geoCache;
  } catch {
    return [];
  }
}

export async function fetchTapinQuote(payload: {
  provinceCode?: number | null;
  cityCode?: number | null;
  province?: string;
  city?: string;
  postalCode?: string;
  address?: string;
  recipientName?: string;
  mobile?: string;
  items: { productId?: string; name?: string; quantity: number; priceToman: number }[];
}): Promise<TapinQuoteResult> {
  try {
    const res = await fetch("/api/local/tapin/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { source: "fallback" };
    const data = (await res.json()) as TapinQuoteResult;
    if (data && data.source === "tapin" && Array.isArray(data.methods) && data.methods.length > 0) {
      return data;
    }
    return { source: "fallback" };
  } catch {
    return { source: "fallback" };
  }
}

export async function fetchTapinTracking(orderId: string, phone: string): Promise<TapinTracking | null> {
  try {
    const res = await fetch(
      `/api/local/tapin/tracking?order_id=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(phone)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    return (await res.json()) as TapinTracking;
  } catch {
    return null;
  }
}