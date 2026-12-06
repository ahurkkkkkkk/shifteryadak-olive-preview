// Author: @mabae / ahura
import {
  demoProducts,
  liveCategories,
  type DemoProduct,
  type LiveCategoryRecord,
} from "@shiftery/contracts";

const LOCAL_API = (process.env.SHIFTERY_API_BASE_URL || "https://shifteryadak.ir").replace(/\/$/, "");

export type CatalogQuery = {
  q?: string;
  sku?: string;
  category?: string;
  brand?: string;
  bikeBrand?: string;
  bikeModel?: string;
  inStock?: string;
  includeOutOfStock?: boolean;
  maxPrice?: string;
  limit?: number;
  perPage?: number;
  page?: number;
};

const bikeBrandByModel: Record<string, string> = {
  CG200: "honda",
  CLICK150: "honda",
  WAVE: "honda",
  LEXI155: "yamaha",
  TNT250: "benelli",
  "MODEL-ALPHA": "sample",
  "MODEL-BETA": "sample",
  "MODEL-GAMMA": "sample",
};

function normalize(value?: string) {
  return (value ?? "").trim().toLocaleLowerCase("fa-IR");
}

export function formatPublicSku(sku?: string, id?: string): string {
  const raw = (sku ?? "").trim();
  if (!raw || /^AHU-[0-9A-F]{8,}/i.test(raw) || raw.length > 18) {
    const digits = (id ?? raw).replace(/\D/g, "").slice(-6);
    return digits ? `SHF-${digits}` : "SHF-1040";
  }
  return raw;
}

function sanitizeProduct(product: DemoProduct): DemoProduct {
  const normalizedQty =
    product.stockStatus === "in_stock" && (!Number.isFinite(Number(product.quantity)) || Number(product.quantity) <= 0)
      ? 10
      : product.quantity;
  return {
    ...product,
    sku: formatPublicSku(product.sku, product.id),
    quantity: normalizedQty,
  };
}

function extractCategoryTerms(categoryQuery: string): string[] {
  const normQuery = normalize(categoryQuery);
  const decodedQuery = (() => {
    try {
      return normalize(decodeURIComponent(categoryQuery));
    } catch {
      return normQuery;
    }
  })();

  const matched = liveCategories.find((c) => {
    const slug = normalize(c.slug);
    const rawSlug = normalize(c.rawSlug);
    const name = normalize(c.name);
    return (
      slug === normQuery ||
      slug === decodedQuery ||
      rawSlug === normQuery ||
      rawSlug === decodedQuery ||
      name === normQuery ||
      name === decodedQuery
    );
  });

  if (!matched) return [normQuery, decodedQuery].filter(Boolean);

  const related = liveCategories.filter(
    (c) =>
      c.id === matched.id ||
      c.parentId === matched.id ||
      c.ancestorSlugs.some((s) => normalize(s) === normalize(matched.slug)),
  );

  const terms = new Set<string>();
  for (const cat of related) {
    terms.add(normalize(cat.slug));
    terms.add(normalize(cat.name));
    const stripped = normalize(
      cat.name
        .replace(/موتور\s*سیکلت/g, "")
        .replace(/لوازم\s*یدکی/g, "")
        .replace(/قطعات/g, "")
        .replace(/جلو\s*و\s*عقب/g, "")
        .trim(),
    );
    if (stripped.length >= 2) {
      terms.add(stripped);
      for (const word of stripped.split(/[\s،,.\-/()]+/)) {
        if (word.length >= 3 && !["های", "براي", "برای", "انواع", "اصلی", "طرح", "سایر"].includes(word)) {
          terms.add(word);
        }
      }
    }
  }
  return Array.from(terms).filter(Boolean);
}

function matchesCategoryQuery(product: DemoProduct, categoryQuery: string): boolean {
  if (!categoryQuery) return true;
  const pCat = normalize(product.category);
  const pSlug = normalize(product.categorySlug);
  const pName = normalize(product.name);
  if (
    pCat === categoryQuery ||
    pCat.includes(categoryQuery) ||
    pSlug === categoryQuery ||
    (product.categorySlugs ?? []).some((s) => {
      const sl = normalize(s);
      return sl === categoryQuery || sl.includes(categoryQuery);
    })
  ) {
    return true;
  }

  const resolvedTerms = extractCategoryTerms(categoryQuery);
  for (const term of resolvedTerms) {
    if (!term) continue;
    if (
      pCat === term ||
      pCat.includes(term) ||
      pSlug === term ||
      pName.includes(term) ||
      (product.categorySlugs ?? []).some((s) => {
        const sl = normalize(s);
        return sl === term || sl.includes(term);
      })
    ) {
      return true;
    }
  }

  const keywordMap: Record<string, string[]> = {
    gear: ["تجهیزات", "کلاه", "کاسکت", "دستکش", "کاپشن", "پروتکتور", "بوت", "کفش", "عینک", "لباس"],
    "riding-gear": ["تجهیزات", "کلاه", "کاسکت", "دستکش", "کاپشن", "پروتکتور", "بوت", "کفش", "عینک", "لباس"],
    "rider-gear": ["تجهیزات", "کلاه", "کاسکت", "دستکش", "کاپشن", "پروتکتور", "بوت", "کفش", "عینک", "لباس"],
    helmet: ["کلاه", "کاسکت"],
    helmets: ["کلاه", "کاسکت"],
    "motorcycle-helmets": ["کلاه", "کاسکت"],
    gloves: ["دستکش"],
    brakes: ["لنت", "ترمز", "دیسک", "کلیپر"],
    "brake-parts": ["لنت", "ترمز", "دیسک", "کلیپر"],
    "brake-pads": ["لنت", "ترمز"],
    "motorcycle-brake-safety": ["لنت", "ترمز", "دیسک", "کلیپر", "پمپ ترمز"],
    transmission: ["زنجیر", "خورشیدی", "تسمه", "کلاچ", "گیربکس", "انتقال"],
    "transmission-parts": ["زنجیر", "خورشیدی", "تسمه", "کلاچ", "گیربکس", "انتقال"],
    "motorcycle-power-transmission": ["زنجیر", "خورشیدی", "تسمه", "کلاچ", "گیربکس", "انتقال", "ساچمه", "فولی"],
    ignition: ["شمع", "برق", "کوئل", "باتری", "استارت", "شارژر", "بوق", "چراغ"],
    electrical: ["شمع", "برق", "کوئل", "باتری", "استارت", "شارژر", "بوق", "چراغ"],
    "electrical-parts": ["شمع", "برق", "کوئل", "باتری", "استارت", "شارژر", "بوق", "چراغ"],
    "motorcycle-electrical-system": ["شمع", "برق", "کوئل", "باتری", "استارت", "شارژر", "بوق", "چراغ", "راهنما", "سنسور"],
    body: ["بدنه", "آینه", "فلاپ", "فرمان", "طلق", "باکس", "قفل", "اکسسوری"],
    "motorcycle-body-parts": ["بدنه", "آینه", "فلاپ", "فرمان", "طلق", "باکس", "قفل", "قاب", "گلگیر", "زین"],
    accessories: ["بدنه", "آینه", "فلاپ", "فرمان", "طلق", "باکس", "قفل", "اکسسوری"],
    "motorcycle-accessories-sport": ["آینه", "طلق", "باکس", "قفل", "اکسسوری", "گارد", "روکش"],
    consumables: ["مصرفی", "روغن", "فیلتر", "لنت", "شمع"],
    "motorcycle-consumables-service": ["مصرفی", "روغن", "فیلتر", "لنت", "شمع"],
    "spare-parts": ["یدکی", "سیلندر", "پیستون", "سوپاپ", "کاربراتور", "انژکتور", "کمک", "جلوبندی"],
    "motorcycle-spare-parts": ["یدکی", "سیلندر", "پیستون", "سوپاپ", "کاربراتور", "انژکتور", "کمک", "فلاپ", "لنت", "چراغ"],
    "motorcycle-engine-parts": ["سیلندر", "پیستون", "سوپاپ", "واشر", "شاتون", "میل", "کاسه نمد", "بلبرینگ", "زنجیر تایم"],
    "motorcycle-suspension": ["کمک", "فنر", "دوشاخ", "کرپی", "بوش", "بلبرینگ"],
    "motorcycle-fuel-air-system": ["بنزین", "کاربرات", "انژکتور", "پمپ بنزین", "شیلنگ", "صافی"],
    "motorcycle-wheels-tires": ["لاستیک", "تایر", "رینگ", "توپی", "پره", "چرخ"],
  };
  const kwList = keywordMap[categoryQuery] ?? [];
  return kwList.some((kw) => pCat.includes(kw) || pName.includes(kw));
}

function filterCatalogProducts(products: DemoProduct[], query: CatalogQuery = {}): DemoProduct[] {
  const q = normalize(query.q);
  const sku = normalize(query.sku);
  const category = normalize(query.category);
  const brand = normalize(query.brand);
  const bikeBrand = normalize(query.bikeBrand);
  const bikeModel = normalize(query.bikeModel);
  const maxPrice = query.maxPrice ? Number(query.maxPrice) : Number.NaN;
  return products.filter((product) => {
    const nameMatch =
      q.length > 0 &&
      (normalize(product.name).includes(q) ||
        normalize(product.category).includes(q) ||
        normalize(product.brand).includes(q) ||
        normalize(product.bikeModel).includes(q));
    const skuMatch =
      (q.length > 0 && normalize(product.sku).includes(q)) ||
      (sku.length > 0 && normalize(product.sku).includes(sku));
    const model = normalize(product.bikeModel);
    const matchesBikeBrand =
      !bikeBrand ||
      model === "universal" ||
      model === "همه مدل‌ها" ||
      normalize(bikeBrandByModel[product.bikeModel] ?? "") === bikeBrand ||
      normalize(product.brand).includes(bikeBrand) ||
      normalize(product.name).includes(bikeBrand);
    if (!query.includeOutOfStock && product.stockStatus === "out_of_stock" && !normalize(product.name).includes(q)) return false;
    if (!query.includeOutOfStock && product.stockStatus === "out_of_stock" && !q) return false;
    if (q && !nameMatch && !skuMatch) return false;
    if (sku && !normalize(product.sku).includes(sku)) return false;
    if (category && !matchesCategoryQuery(product, category)) return false;
    if (brand && !normalize(product.brand).includes(brand)) return false;
    if (bikeModel && model !== bikeModel && !normalize(product.name).includes(bikeModel)) return false;
    if (!matchesBikeBrand) return false;
    if (query.inStock === "1" && product.stockStatus !== "in_stock") return false;
    if (Number.isFinite(maxPrice) && maxPrice >= 0 && product.priceToman > maxPrice) return false;
    return true;
  }).map(sanitizeProduct);
}

export function filterDemoProducts(query: CatalogQuery = {}): DemoProduct[] {
  return filterCatalogProducts(getLiveProductsFallback(), query);
}

export async function listCatalogWithMeta(
  query: CatalogQuery = {},
): Promise<{ items: DemoProduct[]; totalCount: number; page: number; limit: number }> {
  const search = new URLSearchParams();
  for (const key of ["q", "sku", "category", "brand"] as const) {
    const value = query[key];
    if (value) search.set(key, value);
  }
  const limit = query.limit ?? 120;
  const page = query.page ?? 1;
  search.set("limit", String(limit));
  search.set("page", String(page));
  if (query.includeOutOfStock) search.set("include_out_of_stock", "true");

  try {
    const response = await fetch(LOCAL_API + "/api/v1/catalog/products?" + search.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("local API unavailable");
    const payload = (await response.json()) as {
      items?: DemoProduct[];
      totalCount?: number;
      page?: number;
      limit?: number;
    };
    const rawItems = (Array.isArray(payload.items) ? payload.items : demoProducts).map(
      sanitizeProduct,
    );
    const filtered = filterCatalogProducts(rawItems, {
      bikeBrand: query.bikeBrand,
      bikeModel: query.bikeModel,
      inStock: query.inStock,
      includeOutOfStock: query.includeOutOfStock,
      maxPrice: query.maxPrice,
    });
    return {
      items: filtered,
      totalCount: payload.totalCount ?? filtered.length,
      page: payload.page ?? page,
      limit: payload.limit ?? limit,
    };
  } catch {
    if (query.category) {
      return { items: [], totalCount: 0, page, limit };
    }
    const fallback = filterDemoProducts(query);
    return {
      items: fallback,
      totalCount: fallback.length,
      page: 1,
      limit,
    };
  }
}

export async function listCatalog(query: CatalogQuery = {}): Promise<DemoProduct[]> {
  const res = await listCatalogWithMeta(query);
  return res.items;
}

export async function listAllCategories(): Promise<LiveCategoryRecord[]> {
  try {
    const response = await fetch(LOCAL_API + "/api/v1/catalog/categories", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const data = (await response.json()) as { items?: unknown[]; categories?: unknown[] };
      const rows = Array.isArray(data.items)
        ? data.items
        : Array.isArray(data.categories)
          ? data.categories
          : [];
      const normalized = rows.flatMap((value) => {
        if (!value || typeof value !== "object") return [];
        const raw = value as Record<string, unknown>;
        const id = Number(raw.id);
        const slug = String(raw.slug ?? raw.rawSlug ?? "").trim();
        const name = String(raw.name ?? "").trim();
        const count = Number(raw.count ?? raw.productCount ?? 0);
        if (!Number.isSafeInteger(id) || id <= 0 || !slug || !name) return [];
        const parentValue = raw.parentId ?? raw.parent_id ?? raw.parent;
        const parentId = parentValue == null || String(parentValue).trim() === ""
          ? 0
          : Number(typeof parentValue === "object" && parentValue !== null
            ? (parentValue as Record<string, unknown>).id
            : parentValue);
        return [{
          id,
          parentId: Number.isSafeInteger(parentId) && parentId > 0 ? parentId : 0,
          slug,
          rawSlug: String(raw.rawSlug ?? slug),
          name,
          ancestorSlugs: Array.isArray(raw.ancestorSlugs)
            ? raw.ancestorSlugs.map((item) => String(item))
            : [],
          count: Number.isFinite(count) ? Math.max(0, count) : 0,
        } as LiveCategoryRecord];
      });
      if (normalized.length > 0) return normalized;
    }
  } catch {
    // Fall back to the contract data if the local catalog API is unavailable.
  }
  return liveCategories;
}

let cachedLiveProducts: DemoProduct[] | null = null;

export function getLiveProductsFallback(): DemoProduct[] {
  if (cachedLiveProducts) return cachedLiveProducts;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require("node:fs") as typeof import("node:fs");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require("node:path") as typeof import("node:path");
    const candidates = [
      path.resolve(process.cwd(), "../../live-data/live-products.json"),
      path.resolve(process.cwd(), "live-data/live-products.json"),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, "utf8")) as DemoProduct[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          cachedLiveProducts = [...parsed, ...demoProducts];
          return cachedLiveProducts;
        }
      }
    }
  } catch {
    // Fallback to demoProducts
  }
  cachedLiveProducts = demoProducts;
  return cachedLiveProducts;
}

export async function getProduct(slug: string, nameQuery?: string): Promise<DemoProduct | null> {
  const decodedSlug = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();
  const query = nameQuery ? "?q=" + encodeURIComponent(nameQuery) : "";
  try {
    // The imported WooCommerce catalog stores many Persian slugs URL-encoded
    // (for example `%d8%...`). Try the normal route component first, then a
    // literal-encoded path so the Rust router can match that stored slug.
    const encodedCandidates = Array.from(
      new Set([
        encodeURIComponent(decodedSlug),
        encodeURIComponent(encodeURIComponent(decodedSlug).toLowerCase()),
        encodeURIComponent(encodeURIComponent(decodedSlug)),
      ]),
    );
    for (const encodedSlug of encodedCandidates) {
      const response = await fetch(
        LOCAL_API + "/api/v1/catalog/products/" + encodedSlug + query,
        { cache: "no-store", signal: AbortSignal.timeout(8000) },
      );
      if (response.status === 404) continue;
      if (!response.ok) throw new Error("Live catalog API unavailable");
      const payload = (await response.json()) as { item?: DemoProduct };
      if (payload.item) return sanitizeProduct(payload.item);
    }

    // Out-of-stock items are hidden from catalog listings. A direct product
    // URL still needs to resolve for Torob and saved links, so retry with a
    // word taken from that exact slug as the API's required name-search term.
    if (!nameQuery) {
      const slugTerms = decodedSlug
        .split(/[-_]+/u)
        .map((term) => term.trim())
        .filter((term) => term.length >= 2 && !/^\d+$/u.test(term))
        .slice(0, 10);
      const encodedSlug = encodedCandidates[encodedCandidates.length - 1];
      for (const term of slugTerms) {
        const response = await fetch(
          LOCAL_API +
            "/api/v1/catalog/products/" +
            encodedSlug +
            "?q=" +
            encodeURIComponent(term),
          { cache: "no-store", signal: AbortSignal.timeout(5000) },
        );
        if (response.status === 404) continue;
        if (!response.ok) throw new Error("Live catalog API unavailable");
        const payload = (await response.json()) as { item?: DemoProduct };
        if (payload.item) return sanitizeProduct(payload.item);
      }
    }
    return null;
  } catch {
    const allProducts = getLiveProductsFallback().filter(
      (item) => !item.id.startsWith("demo-") && !item.slug.startsWith("demo-"),
    );
    const slugLower = decodedSlug.toLowerCase();
    const product = allProducts.find(
      (item) =>
        item.slug === decodedSlug ||
        item.slug.toLowerCase() === slugLower ||
        item.id === decodedSlug ||
        item.id === `demo-home-${decodedSlug}`,
    );
    if (!product) return null;
    const q = normalize(nameQuery);
    const nameMatch = q.length > 0 && normalize(product.name).includes(q);
    if (product.id.startsWith("demo-") && product.stockStatus === "out_of_stock" && !nameMatch) {
      return null;
    }
    return sanitizeProduct(product);
  }
}
