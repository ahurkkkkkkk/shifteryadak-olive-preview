// Author: @mabae / ahura
import { NextResponse } from "next/server";
import type { DemoProduct } from "@shiftery/contracts";
import {
  SITEMAP_STABLE_LASTMOD,
  canonicalProductUrl,
  cleanSeoBikeModel,
  cleanSeoSku,
  encodeAssetUrl,
  escapeXml,
  isTestCatalogProduct,
} from "@/lib/seo-helpers";

export async function GET() {
  const apiBase =
    process.env.SHIFTERY_API_BASE_URL ||
    process.env.NEXT_PUBLIC_RUST_API_URL ||
    "http://127.0.0.1:8787";

  let items: DemoProduct[] = [];
  try {
    const res = await fetch(
      `${apiBase}/api/v1/catalog/products?limit=20000&page=1&include_out_of_stock=true`,
      {
        next: { revalidate: 900 },
        signal: AbortSignal.timeout(20000),
      },
    );
    if (res.ok) {
      const payload = (await res.json()) as { items?: DemoProduct[] };
      items = Array.isArray(payload.items) ? payload.items : [];
    }
  } catch {
    items = [];
  }

  // Real per-product update timestamps for accurate <lastmod> (best effort).
  let timestamps: Record<string, string> = {};
  try {
    const tsRes = await fetch(`${apiBase}/api/v1/catalog/product-timestamps`, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(8000),
    });
    if (tsRes.ok) {
      const tsPayload = (await tsRes.json()) as { timestamps?: Record<string, string> };
      if (tsPayload.timestamps && typeof tsPayload.timestamps === "object") {
        timestamps = tsPayload.timestamps;
      }
    }
  } catch {
    timestamps = {};
  }

  const seen = new Set<string>();
  const urlBlocks: string[] = [];

  for (const product of items) {
    if (isTestCatalogProduct(product)) continue;
    if (!product.slug) continue;

    const loc = canonicalProductUrl(product.slug);
    if (seen.has(loc)) continue;
    seen.add(loc);

    const seoSku = cleanSeoSku(product.sku, product.name, product.id);
    const seoModel = cleanSeoBikeModel(product.bikeModel, product.name);
    const captionParts = [product.name];
    if (seoModel) captionParts.push(`مناسب ${seoModel}`);
    if (product.brand?.trim()) captionParts.push(`برند ${product.brand.trim()}`);
    captionParts.push(`کد فنی ${seoSku}`);

    const imgLoc = encodeAssetUrl(product.imageUrl);
    const lastmod = timestamps[String(product.id)] || SITEMAP_STABLE_LASTMOD;

    urlBlocks.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n    <image:image>\n      <image:loc>${escapeXml(imgLoc)}</image:loc>\n      <image:title>${escapeXml(product.name)}</image:title>\n      <image:caption>${escapeXml(captionParts.join(" | "))}</image:caption>\n    </image:image>\n  </url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urlBlocks.join("\n")}\n</urlset>\n`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=900, stale-while-revalidate=3600",
    },
  });
}
