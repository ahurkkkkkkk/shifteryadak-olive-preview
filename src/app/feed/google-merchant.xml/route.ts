// Author: @mabae / ahura
import { NextResponse } from "next/server";
import type { DemoProduct } from "@shiftery/contracts";
import {
  SITE_URL,
  buildSeoProductDescription,
  canonicalProductUrl,
  cleanSeoBikeModel,
  cleanSeoCategory,
  cleanSeoSku,
  escapeXml,
  isTestCatalogProduct,
  resolveMerchantImageUrl,
} from "@/lib/seo-helpers";

export async function GET() {
  const apiBase =
    process.env.SHIFTERY_API_BASE_URL ||
    process.env.NEXT_PUBLIC_RUST_API_URL ||
    "http://127.0.0.1:8787";

  let items: DemoProduct[] = [];
  try {
    const res = await fetch(`${apiBase}/api/v1/catalog/products?limit=2500&page=1`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const payload = (await res.json()) as { items?: DemoProduct[] };
      items = Array.isArray(payload.items) ? payload.items : [];
    }
  } catch {
    items = [];
  }

  const itemsXml = items
    .filter((p) => !isTestCatalogProduct(p) && Boolean(p.slug) && p.priceToman > 0)
    .slice(0, 2000)
    .map((p) => {
      const priceIrr = Math.max(0, p.priceToman) * 10;
      const avail = p.stockStatus === "in_stock" && p.quantity > 0 ? "in_stock" : "out_of_stock";
      const img = resolveMerchantImageUrl(p.imageUrl);
      const link = canonicalProductUrl(p.slug);
      const seoSku = cleanSeoSku(p.sku, p.name, p.id);
      const seoModel = cleanSeoBikeModel(p.bikeModel, p.name);
      const seoCat = cleanSeoCategory(p.category);
      const seoDesc = buildSeoProductDescription(p);
      const productType = seoModel ? `${seoCat} > ${seoModel}` : seoCat;
      const brand = (p.brand || "شیفتر یدک").trim();

      return `    <item>
      <g:id>${escapeXml(String(p.id))}</g:id>
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${escapeXml(seoDesc)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(img)}</g:image_link>
      <g:availability>${avail}</g:availability>
      <g:price>${priceIrr} IRR</g:price>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:mpn>${escapeXml(seoSku)}</g:mpn>
      <g:identifier_exists>no</g:identifier_exists>
      <g:condition>new</g:condition>
      <g:product_type>${escapeXml(productType)}</g:product_type>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>شیفتر یدک | فید رسمی قطعات و لوازم یدکی موتورسیکلت</title>
    <link>${SITE_URL}</link>
    <description>فید ساختاریافته قطعات یدکی، لوازم مصرفی و تجهیزات موتورسیکلت شیفتر یدک</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
