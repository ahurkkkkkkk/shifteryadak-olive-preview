// Author: @mabae / ahura
import { NextResponse } from "next/server";
import { listAllCategories } from "@/lib/catalog";
import { INFO_PAGE_CANONICAL, type InfoPageKey } from "@/lib/info-pages";
import {
  SITE_URL,
  SITEMAP_STABLE_LASTMOD,
  canonicalCategoryUrl,
  encodeSlugPath,
  escapeXml,
} from "@/lib/seo-helpers";

export async function GET() {
  const coreEntries: Array<{ loc: string; freq: string; prio: string }> = [
    { loc: SITE_URL, freq: "daily", prio: "1.0" },
    { loc: `${SITE_URL}/shop`, freq: "daily", prio: "0.95" },
    { loc: `${SITE_URL}/find-parts`, freq: "weekly", prio: "0.90" },
    { loc: `${SITE_URL}/compare`, freq: "weekly", prio: "0.75" },
    { loc: `${SITE_URL}/guide`, freq: "weekly", prio: "0.90" },
    { loc: `${SITE_URL}/blog`, freq: "weekly", prio: "0.85" },
    { loc: `${SITE_URL}/fitment`, freq: "weekly", prio: "0.90" },
    { loc: `${SITE_URL}/price-index`, freq: "daily", prio: "0.90" },
    { loc: `${SITE_URL}/diagnose`, freq: "weekly", prio: "0.88" },
    { loc: `${SITE_URL}/order-tracking`, freq: "monthly", prio: "0.60" },
  ];

  for (const key of Object.keys(INFO_PAGE_CANONICAL) as InfoPageKey[]) {
    const slug = encodeSlugPath(INFO_PAGE_CANONICAL[key]);
    if (slug) {
      coreEntries.push({
        loc: `${SITE_URL}/${slug}`,
        freq: "monthly",
        prio: "0.65",
      });
    }
  }

  const categories = await listAllCategories();
  const seen = new Set<string>(coreEntries.map((item) => item.loc));

  for (const cat of categories) {
    if (cat.count <= 0) continue;
    const slug = (cat.rawSlug || cat.slug || "").trim();
    if (!slug) continue;
    const loc = canonicalCategoryUrl(slug);
    if (seen.has(loc)) continue;
    seen.add(loc);
    coreEntries.push({
      loc,
      freq: "weekly",
      prio: cat.count >= 100 ? "0.88" : "0.80",
    });
  }

  const urlsXml = coreEntries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${SITEMAP_STABLE_LASTMOD}</lastmod>\n    <changefreq>${entry.freq}</changefreq>\n    <priority>${entry.prio}</priority>\n  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
