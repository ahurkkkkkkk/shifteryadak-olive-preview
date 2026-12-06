// Author: @mabae / ahura
import { demoProducts, type DemoProduct } from "@shiftery/contracts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const LOCAL_RUST_API = "https://shifteryadak.ir";
const NO_STORE = { "Cache-Control": "no-store" };

function normalizeRustProduct(raw: Record<string, unknown>): DemoProduct {
  const priceToman = Number(raw.priceToman ?? raw.price_toman ?? 0);
  const priceIrr = Number(raw.priceIrr ?? raw.price_irr ?? priceToman * 10);
  const stockStatus =
    raw.stockStatus === "in_stock" || raw.stock_status === "in_stock"
      ? "in_stock"
      : "out_of_stock";
  const rawQty = Number(raw.quantity ?? raw.quantityAvailable ?? 0);
  const normalizedQty =
    stockStatus === "in_stock" && (!Number.isFinite(rawQty) || rawQty <= 0)
      ? 10
      : Number.isFinite(rawQty) && rawQty > 0
        ? rawQty
        : 0;
  return {
    id: String(raw.id ?? ""),
    slug: String(raw.slug ?? raw.id ?? ""),
    sku: String(raw.sku ?? ""),
    name: String(raw.name ?? raw.nameFa ?? ""),
    nameFa: String(raw.nameFa ?? raw.name ?? ""),
    category: String(raw.category ?? "سایر دسته‌ها"),
    categorySlug: String(raw.categorySlug ?? raw.category_slug ?? ""),
    categorySlugs: Array.isArray(raw.categorySlugs)
      ? (raw.categorySlugs as string[])
      : [],
    brand: String(raw.brand ?? "شیفتر یدک"),
    brandFa: String(raw.brandFa ?? raw.brand ?? "شیفتر یدک"),
    bikeModel: String(raw.bikeModel ?? raw.bike_model ?? "همه مدل‌ها"),
    vehicleModel: String(raw.vehicleModel ?? raw.bikeModel ?? raw.bike_model ?? "همه مدل‌ها"),
    priceToman,
    priceIrr,
    stockStatus,
    quantity: normalizedQty,
    quantityAvailable: normalizedQty,
    description: String(raw.description ?? raw.summaryFa ?? ""),
    summaryFa: String(raw.summaryFa ?? raw.description ?? ""),
    imageUrl: String(raw.imageUrl ?? raw.image_url ?? "/shiftery-logo.png"),
    source: "live-mariadb",
  } as unknown as DemoProduct;
}

async function resolveIds(ids: string[]): Promise<DemoProduct[]> {
  const resolved: DemoProduct[] = [];
  for (const id of ids.slice(0, 40)) {
    // Composite "base::variationId" lines from the variation picker.
    // Author: @mabae / ahura
    const sep = id.indexOf("::");
    const baseId = sep >= 0 ? id.slice(0, sep) : id;
    const varId = sep >= 0 ? id.slice(sep + 2) : "";
    const candidateIds = baseId.startsWith("demo-home-")
      ? [baseId, baseId.replace(/^demo-home-/, "")]
      : [baseId, `demo-home-${baseId}`];
    let matched: DemoProduct | null = null;
    for (const candidateId of candidateIds) {
      try {
        const res = await fetch(
          `${LOCAL_RUST_API}/api/v1/catalog/products/${encodeURIComponent(candidateId)}`,
          { cache: "no-store", signal: AbortSignal.timeout(5000) },
        );
        if (res.ok) {
          const data = (await res.json()) as { item?: Record<string, unknown> };
          if (data.item) {
            const norm = normalizeRustProduct({ ...data.item, id });
            if (varId && Array.isArray(data.item.variations)) {
              const v = (data.item.variations as Array<Record<string, unknown>>).find(
                (x) => String(x.id ?? "") === varId,
              );
              if (v) {
                const vp = Number(v.priceToman ?? v.price_toman ?? 0);
                const opts = (v.options ?? {}) as Record<string, string>;
                const label = Object.values(opts).join(" / ");
                matched = {
                  ...norm,
                  priceToman: vp > 0 ? vp : norm.priceToman,
                  priceIrr: (vp > 0 ? vp : norm.priceToman) * 10,
                  stockStatus: v.stockStatus === "out_of_stock" ? "out_of_stock" : "in_stock",
                  quantity: Number(v.quantity ?? norm.quantity) || norm.quantity,
                  name: label ? `${norm.name} (${label})` : norm.name,
                  imageUrl: String(v.imageUrl ?? v.image_url ?? norm.imageUrl) || norm.imageUrl,
                } as DemoProduct;
              } else {
                matched = norm;
              }
            } else {
              matched = norm;
            }
            break;
          }
        }
      } catch {
        // fallback below
      }
    }
    if (matched) {
      resolved.push(matched);
      continue;
    }
    const fallback = demoProducts.find(
      (p) => p.id === baseId || p.slug === baseId || p.id === `demo-home-${baseId}`,
    );
    if (fallback) resolved.push({ ...fallback, id });
  }
  return resolved;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawIds = url.searchParams.get("ids") ?? "";
  const ids = rawIds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const items = await resolveIds(ids);
  return Response.json({ items, products: items }, { status: 200, headers: NO_STORE });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { ids?: string[] };
    const ids = Array.isArray(body.ids) ? body.ids : [];
    const items = await resolveIds(ids);
    return Response.json({ items, products: items }, { status: 200, headers: NO_STORE });
  } catch {
    return Response.json({ items: [], products: [] }, { status: 200, headers: NO_STORE });
  }
}
