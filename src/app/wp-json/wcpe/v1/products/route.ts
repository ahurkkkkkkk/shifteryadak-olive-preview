// Author: @mabae / ahura
import { NextRequest, NextResponse } from "next/server";
import {
  buildSeoProductDescription,
  canonicalProductUrl,
  cleanSeoSku,
  encodeAssetUrl,
  isTestCatalogProduct,
} from "@/lib/seo-helpers";

const RUST_TOROB_API = "http://127.0.0.1:8787/api/v1/torob/products";
const CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};
const QUERY_FIELDS = ["page", "per_page", "page_unique", "page_url"] as const;

type TorobRequestBody = Record<string, unknown>;

function valueAsString(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value) && value.length === 1) {
    const [only] = value;
    if (typeof only === "string" || typeof only === "number") return String(only);
  }
  return null;
}

async function requestParams(request: NextRequest): Promise<URLSearchParams> {
  const params = new URLSearchParams(request.nextUrl.searchParams);
  if (request.method !== "POST") return params;

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  let body: TorobRequestBody;
  if (contentType.includes("application/json")) {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new TypeError("Torob request body must be a JSON object");
    }
    body = parsed as TorobRequestBody;
  } else {
    const form = await request.formData();
    body = Object.fromEntries(form.entries());
  }

  const aliases: Record<(typeof QUERY_FIELDS)[number], string[]> = {
    page: ["page"],
    per_page: ["per_page", "perPage"],
    page_unique: ["page_unique", "pageUnique", "page_uniques"],
    page_url: ["page_url", "pageUrl", "page_urls"],
  };
  for (const field of QUERY_FIELDS) {
    const value = aliases[field]
      .map((key) => body[key])
      .find((candidate) => candidate !== undefined && candidate !== null);
    const normalized = valueAsString(value);
    if (normalized !== null && normalized !== "") params.set(field, normalized);
  }
  return params;
}

function sanitizeTorobPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return payload;
  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.products)) return payload;

  const cleanedProducts = record.products.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    const id = String(item.page_unique ?? "");
    const title = String(item.title ?? "");
    const pageUrl = String(item.page_url ?? "");
    const slugFromUrl = pageUrl.split("/product/")[1] ?? "";
    const spec = (item.spec && typeof item.spec === "object" ? item.spec : {}) as Record<string, unknown>;
    const rawSku = String(spec.sku ?? "");
    if (isTestCatalogProduct({ id, slug: slugFromUrl, sku: rawSku, name: title })) {
      return [];
    }
    const seoSku = cleanSeoSku(rawSku, title, id);
    const brand = String(spec.brand ?? "");
    const bikeModel = String(spec.bike_model ?? "");
    const cleanUrl = slugFromUrl ? canonicalProductUrl(slugFromUrl) : pageUrl;
    const cleanImg = typeof item.image_link === "string" ? encodeAssetUrl(item.image_link) : item.image_link;
    const shortDesc = buildSeoProductDescription({
      name: title,
      description: typeof item.short_desc === "string" ? item.short_desc : "",
      brand,
      bikeModel,
      sku: seoSku,
      id,
      category: typeof item.category_name === "string" ? item.category_name : "",
    });

    return [
      {
        ...item,
        subtitle: brand ? `${brand} | ${seoSku}` : seoSku,
        page_url: cleanUrl,
        image_link: cleanImg,
        image_links: cleanImg ? [cleanImg] : item.image_links,
        short_desc: shortDesc,
        spec: {
          ...spec,
          sku: seoSku,
        },
      },
    ];
  });

  return {
    ...record,
    products: cleanedProducts,
  };
}

async function handleTorobRequest(request: NextRequest): Promise<NextResponse> {
  let params: URLSearchParams;
  try {
    params = await requestParams(request);
  } catch {
    return NextResponse.json({ error: "invalid_torob_request" }, { status: 400, headers: CACHE_HEADERS });
  }

  try {
    const query = params.toString();
    const response = await fetch(`${RUST_TOROB_API}${query ? `?${query}` : ""}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return NextResponse.json(
        { error: "invalid_torob_upstream_response" },
        { status: 502, headers: CACHE_HEADERS },
      );
    }
    return NextResponse.json(sanitizeTorobPayload(payload), { status: response.status, headers: CACHE_HEADERS });
  } catch {
    return NextResponse.json({ error: "torob_feed_unavailable" }, { status: 503, headers: CACHE_HEADERS });
  }
}

export const GET = handleTorobRequest;
export const POST = handleTorobRequest;
