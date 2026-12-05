// Author: @mabae / ahura
export const SITE_URL = "https://shifteryadak.ir";
export const SITEMAP_STABLE_LASTMOD = "2026-11-17T00:00:00Z";

export const INDEXABLE_ROBOTS = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large" as const,
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

const SCIENTIFIC_SKU_RE = /(?:^\d+(?:\.\d+)?e[+-]?\d+(?:[-_]\w+)?$|\b\d+(?:\.\d+)?e[+-]\d+)/i;
const INTERNAL_HASH_SKU_RE = /^AHU-[0-9A-F]{8,}/i;
const VALID_MERCHANT_SKU_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]{1,46}$/;
const OEM_IN_NAME_RE = /(?:کد\s*فنی|OEM)\s*[:(]?\s*([A-Za-z0-9][A-Za-z0-9._/-]{2,28})\)?/i;

const SYNTHETIC_DEMO_SLUGS = new Set([
  "silver-arc-mirror-pair",
  "cloudline-city-gloves",
  "north-road-brake-pads",
  "blue-orbit-chain-kit",
  "demo-cg200-drive-set",
  "silver-arc-spark-plug",
  "demo-gear-006",
  "demo-pad-001",
]);

export function decodeMulti(value: string, maxPasses = 3): string {
  let current = value.trim();
  for (let i = 0; i < maxPasses; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current;
}

export function encodeSlugPath(slugOrPath: string): string {
  const clean = decodeMulti(slugOrPath).replace(/^\/+|\/+$/g, "");
  if (!clean) return "";
  return clean
    .split("/")
    .filter(Boolean)
    .map((segment) =>
      encodeURIComponent(segment)
        .toLowerCase()
        .replace(/%[0-9a-f]{2}/g, (m) => m.toLowerCase()),
    )
    .join("/");
}

export function canonicalProductUrl(slug: string): string {
  return `${SITE_URL}/product/${encodeSlugPath(slug)}`;
}

export function canonicalCategoryUrl(slugOrSegments: string | string[]): string {
  const joined = Array.isArray(slugOrSegments) ? slugOrSegments.join("/") : slugOrSegments;
  return `${SITE_URL}/product-category/${encodeSlugPath(joined)}`;
}

export function encodeAssetUrl(urlOrPath?: string): string {
  const raw = (urlOrPath ?? "").trim();
  if (!raw) return `${SITE_URL}/shiftery-logo.png`;
  try {
    const parsed =
      raw.startsWith("http://") || raw.startsWith("https://")
        ? new URL(raw)
        : new URL(raw.startsWith("/") ? raw : `/${raw}`, SITE_URL);
    const encodedPath = parsed.pathname
      .split("/")
      .map((part) => (part ? encodeURIComponent(decodeMulti(part)) : ""))
      .join("/");
    return `${parsed.origin}${encodedPath}${parsed.search}`;
  } catch {
    return `${SITE_URL}/shiftery-logo.png`;
  }
}

export function resolveMerchantImageUrl(urlOrPath?: string): string {
  const raw = (urlOrPath ?? "").trim();
  if (!raw || raw === "/shiftery-logo.png" || raw.endsWith("/shiftery-logo.png")) {
    return `${SITE_URL}/opengraph-image`;
  }
  return encodeAssetUrl(raw);
}

export function isTestCatalogProduct(product: {
  id?: string | number;
  slug?: string;
  sku?: string;
  name?: string;
}): boolean {
  const id = String(product.id ?? "").trim();
  const slug = decodeMulti(String(product.slug ?? "")).toLowerCase();
  const sku = String(product.sku ?? "").trim().toUpperCase();
  const name = String(product.name ?? "").trim();
  return (
    id === "57173" ||
    slug === "test-purchase-1000-toman" ||
    SYNTHETIC_DEMO_SLUGS.has(slug) ||
    sku === "TEST-PURCHASE-1000" ||
    sku.startsWith("DEMO-") ||
    name.includes("محصول تست خرید")
  );
}

export function isCorruptedOrEmptySku(sku?: string): boolean {
  const raw = (sku ?? "").trim();
  if (!raw) return true;
  if (SCIENTIFIC_SKU_RE.test(raw)) return true;
  if (INTERNAL_HASH_SKU_RE.test(raw)) return true;
  if (!VALID_MERCHANT_SKU_RE.test(raw)) return true;
  return false;
}

export function cleanSeoSku(sku?: string, productName?: string, productId?: string): string {
  const raw = (sku ?? "").trim();
  if (!isCorruptedOrEmptySku(raw)) return raw;

  const fromName = OEM_IN_NAME_RE.exec(productName ?? "")?.[1]?.trim();
  if (fromName && !SCIENTIFIC_SKU_RE.test(fromName) && VALID_MERCHANT_SKU_RE.test(fromName)) {
    return fromName;
  }

  const digits = String(productId ?? "").replace(/\D/g, "").slice(-6);
  return digits ? `SHF-${digits}` : "SHF-OEM";
}

export function cleanSeoCategory(category?: string): string {
  const raw = String(category ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    !raw ||
    /^\d+$/.test(raw) ||
    raw.toLowerCase() === "uncategorized" ||
    raw === "دسته‌بندی نشده" ||
    raw === "دسته بندی نشده"
  ) {
    return "لوازم یدکی موتورسیکلت";
  }
  return raw.length > 110 ? raw.slice(0, 110).trim() : raw;
}

export function cleanSeoBikeModel(bikeModel?: string, productName?: string): string {
  const raw = (bikeModel ?? "").trim();
  if (raw && raw !== "1E+16" && !SCIENTIFIC_SKU_RE.test(raw)) {
    return raw;
  }
  const name = (productName ?? "").trim();
  const knownModels = [
    "هوندا کلیک 150",
    "هوندا کلیک",
    "کلیک 150",
    "CLICK150",
    "NMAX155",
    "AEROX",
    "آیروکس",
    "PCX",
    "ADV",
    "بنلی",
    "آپاچی",
    "پالس",
    "هوندا 125",
    "CG125",
    "یاماها",
    "هوندا",
  ];
  for (const candidate of knownModels) {
    if (name.toLowerCase().includes(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return "";
}

export function buildSeoProductDescription(product: {
  name: string;
  description?: string;
  brand?: string;
  bikeModel?: string;
  sku?: string;
  id?: string;
  category?: string;
}): string {
  const stripped = String(product.description ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (stripped.length >= 65 && !SCIENTIFIC_SKU_RE.test(stripped)) {
    if (stripped.length <= 850) return stripped;
    const cut = stripped.slice(0, 845);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 400 ? cut.slice(0, lastSpace) : cut).trim()}...`;
  }

  const seoSku = cleanSeoSku(product.sku, product.name, product.id);
  const seoModel = cleanSeoBikeModel(product.bikeModel, product.name);
  const seoCat = cleanSeoCategory(product.category);
  const brandPart = product.brand?.trim() ? ` برند ${product.brand.trim()}` : "";
  const modelPart = seoModel ? ` مناسب ${seoModel}` : "";
  const catPart = seoCat ? ` در دسته ${seoCat}` : "";
  return `خرید آنلاین ${product.name}${modelPart}${brandPart} با کد فنی ${seoSku}${catPart}؛ همراه با تضمین اصالت کالا، ۱۰ روز ضمانت بازگشت و ارسال سریع به سراسر ایران از فروشگاه شیفتر یدک.`;
}

/** Keep meta descriptions within Google's ~160-char display window. */
export function truncateMetaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
