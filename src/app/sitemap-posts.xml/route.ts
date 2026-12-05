// Author: @mabae / ahura
import { NextResponse } from "next/server";
import { WP_BLOG_POSTS } from "@/lib/wp-blog";
import { encodeSlugPath, escapeXml, SITE_URL, SITEMAP_STABLE_LASTMOD } from "@/lib/seo-helpers";

export async function GET() {
  const urls = WP_BLOG_POSTS.map((post) => {
    const slug = encodeSlugPath(post.slug);
    const modified = post.modifiedAt || post.publishedAt || SITEMAP_STABLE_LASTMOD;
    const parsedDate = new Date(modified);
    const lastmod = Number.isNaN(parsedDate.getTime()) ? SITEMAP_STABLE_LASTMOD : parsedDate.toISOString();
    return `  <url>\n    <loc>${escapeXml(`${SITE_URL}/${slug}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.70</priority>\n  </url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${escapeXml(`${SITE_URL}/blog`)}</loc>\n    <lastmod>${SITEMAP_STABLE_LASTMOD}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>\n${urls.join("\n")}\n</urlset>\n`;
  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
