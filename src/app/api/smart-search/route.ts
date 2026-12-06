// Author: @mabae / ahura
import { NextResponse } from "next/server";
import { demoProducts, type DemoProduct } from "@shiftery/contracts";
import { formatPublicSku, getLiveProductsFallback } from "@/lib/catalog";
import { analyzeAndCorrectSearchQuery } from "@/lib/fa-normalize";

const LOCAL_API = "http://127.0.0.1:8787";

export type SssIndexedProduct = {
  product: DemoProduct;
  displaySku: string;
  parenCodes: string[];
  normText: string;
  mfr: string;
  models: string[];
  bikeClass: string;
  dispGroup: string;
  countryKey: string;
  countryName: string;
  countryFlag: string;
  pbrandKey: string;
  pbrandLabel: string;
  positions: string[];
  sssCategory: string;
};

const MODEL_SPECS: Array<{
  key: string;
  label: string;
  mfr: string;
  bikeClass: "scooter" | "street" | "trail" | "cruiser";
  dispGroup: "125" | "150-160" | "180-200" | "250+";
  tokens: string[];
}> = [
  {
    key: "click150",
    label: "هوندا کلیک 150 / 160",
    mfr: "honda",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["کلیک", "واریو", "click", "vario", "k59", "k60", "k97", "k2s"],
  },
  {
    key: "adv150",
    label: "هوندا ADV 150 / 160",
    mfr: "honda",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["ای دی وی", "ادو", "adv", "adv150", "adv160", "k0w"],
  },
  {
    key: "pcx150",
    label: "هوندا PCX 150 / 160",
    mfr: "honda",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["پی سی ایکس", "پیسیایکس", "pcx", "pcx150", "pcx160", "k97", "k1z"],
  },
  {
    key: "crf250",
    label: "هوندا CRF 250L",
    mfr: "honda",
    bikeClass: "trail",
    dispGroup: "250+",
    tokens: ["سی آر اف", "crf", "crf250", "kzz"],
  },
  {
    key: "wave125",
    label: "هوندا ویو 125",
    mfr: "honda",
    bikeClass: "scooter",
    dispGroup: "125",
    tokens: ["ویو", "wave", "wave125", "kph", "k73"],
  },
  {
    key: "aerox155",
    label: "یاماها آیروکس 155",
    mfr: "yamaha",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["ایروکس", "آیروکس", "aerox", "nvx", "b65", "bbp"],
  },
  {
    key: "nmax155",
    label: "یاماها ان مکس 155",
    mfr: "yamaha",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["ان مکس", "انمکس", "nmax", "n max", "2dp", "b6h"],
  },
  {
    key: "lexi155",
    label: "یاماها لکسی 155",
    mfr: "yamaha",
    bikeClass: "scooter",
    dispGroup: "150-160",
    tokens: ["لکسی", "lexi", "lexi155"],
  },
  {
    key: "tnt150",
    label: "بنلی TNT 150",
    mfr: "benelli",
    bikeClass: "street",
    dispGroup: "150-160",
    tokens: ["بنلی 150", "tnt150", "tnt15", "بنلی تک", "ستکو"],
  },
  {
    key: "tnt250",
    label: "بنلی TNT 250",
    mfr: "benelli",
    bikeClass: "street",
    dispGroup: "250+",
    tokens: ["بنلی", "benelli", "tnt", "tnt25", "tnt250", "302s", "جفت سیلندر"],
  },
  {
    key: "leoncino",
    label: "بنلی لئونچینو / کا-لایت",
    mfr: "benelli",
    bikeClass: "cruiser",
    dispGroup: "250+",
    tokens: ["لئونچینو", "leoncino", "کا لایت", "k light"],
  },
  {
    key: "ns200",
    label: "باجاج پالس NS 200",
    mfr: "bajaj",
    bikeClass: "street",
    dispGroup: "180-200",
    tokens: ["ان اس", "آر اس", "ns200", "rs200", "پالس ان اس", "ns 200"],
  },
  {
    key: "pulsar180",
    label: "باجاج پالس 180 / UG4",
    mfr: "bajaj",
    bikeClass: "street",
    dispGroup: "180-200",
    tokens: ["پالس", "pulsar", "پالسار", "بوکسر", "باکسر", "boxer", "ug4", "دیسکور"],
  },
  {
    key: "apache180",
    label: "تی‌وی‌اس آپاچی 180 / 200",
    mfr: "tvs",
    bikeClass: "street",
    dispGroup: "180-200",
    tokens: ["آپاچی", "اپاچی", "apache", "rtr", "tvs", "تی وی اس"],
  },
  {
    key: "city150",
    label: "کی‌وی سیتی 150",
    mfr: "keeway",
    bikeClass: "street",
    dispGroup: "125",
    tokens: [
      "کی وی",
      "کی‌وی",
      "keeway",
      "وویانگ",
      "هوندا ۱۲۵",
      "هوندا 125",
      "cg125",
      "cdi",
      "طرح هوندا",
      "کویر",
      "kavir",
      "اس وای ام",
      "sym",
      "وسپا",
      "vespa",
      "زونتس",
      "zontes",
    ],
  },
];

const COUNTRY_RULES: Array<{
  key: string;
  name: string;
  flag: string;
  tokens: string[];
}> = [
  { key: "japan", name: "ژاپن", flag: "🇯🇵", tokens: ["ژاپن", "ژاپنی", "japan", "japanese", "ngk", "did", "FCC", "fcc", "bando", "باندو", "کیهین", "keihin", "showa"] },
  { key: "china", name: "چین", flag: "🇨🇳", tokens: ["چین", "چینی", "china", "chinese", "کوکما", "cookma", "بنلی", "benelli", "کی وی", "keeway", "زونتس", "zontes"] },
  { key: "indonesia", name: "اندونزی", flag: "🇮🇩", tokens: ["اندونزی", "indonesia", "واریو", "vario", "آیروکس", "ایروکس", "aerox", "nmax", "ان مکس"] },
  { key: "thailand", name: "تایلند", flag: "🇹🇭", tokens: ["تایلند", "تایلندی", "thailand", "thai", "کلیک", "click", "pcx", "adv", "ویو", "wave"] },
  { key: "iran", name: "ایران", flag: "🇮🇷", tokens: ["ایران", "ایرانی", "شرکتی", "iran", "کبیر", "کویر", "هانی", "طرح", "۱۲۵", "125", "تکتاز", "نیروموتور", "دینو"] },
];

const POSITION_RULES: Array<{ key: string; tokens: string[] }> = [
  { key: "transmission", tokens: ["کلاچ", "تسمه", "فولی", "ساچمه", "گیربکس", "بلبرینگ", "پولی", "زنجیر", "خورشیدی"] },
  {
    key: "engine",
    tokens: [
      "سیلندر",
      "پیستون",
      "رینگ",
      "سوپاپ",
      "واشر",
      "شاتون",
      "شمع",
      "انژکتور",
      "پمپ بنزین",
      "واترپمپ",
      "واتر",
      "کوئل",
      "کویل",
      "استارت",
      "رادیاتور",
      "اگزوز",
      "روغن",
      "فیلتر",
    ],
  },
  { key: "front", tokens: ["جلو", "front", "فرمان", "کمک جلو", "دیسک جلو", "لنت جلو", "چرخ جلو", "گلگیر جلو"] },
  { key: "rear", tokens: ["عقب", "rear", "back", "کمک عقب", "لنت عقب", "دیسک عقب", "خطر عقب", "چرخ عقب", "گلگیر عقب"] },
  {
    key: "body",
    tokens: ["فلاپ", "قاب", "کاور", "بدنه", "آینه", "زین", "چراغ", "راهنما", "کیلومتر", "کنتور", "گلگیر", "طلق", "باکس", "کلاه", "کاسکت", "دستکش"],
  },
];

const CATEGORY_RULES: Array<{ key: string; tokens: string[] }> = [
  { key: "brake", tokens: ["لنت", "ترمز", "دیسک", "کلیپر", "پمپ ترمز", "کاسه چرخ"] },
  { key: "suspension", tokens: ["کمک", "تعلیق", "جلوبندی", "فرمان", "دوشاخ", "بوش", "کاسه نمد کمک"] },
  { key: "transmission", tokens: ["کلاچ", "تسمه", "فولی", "پولی", "ساچمه", "گیربکس", "زنجیر", "خورشیدی", "انتقال"] },
  {
    key: "engine",
    tokens: ["سیلندر", "پیستون", "سوپاپ", "رینگ", "شاتون", "انجین", "موتوری", "شمع", "کوئل", "کویل", "انژکتور", "کاربراتور", "پمپ بنزین", "واترپمپ", "رادیاتور", "استارت", "روغن", "فیلتر"],
  },
  { key: "body", tokens: ["فلاپ", "قاب", "کاور", "بدنه", "آینه", "چراغ", "راهنما", "زین", "طلق", "کیلومتر", "گلگیر", "کلاه", "کاسکت", "دستکش", "باکس", "قفل"] },
];

const SYNONYMS: Record<string, string[]> = {
  کویل: ["کوئل"],
  کوئل: ["کویل"],
  بوشک: ["بوش"],
  بوش: ["بوشک"],
  لقی: ["بلبرینگ"],
  بلبرینگ: ["لقی"],
  واترپمپ: ["واتر"],
  واتر: ["واترپمپ"],
  کنتور: ["کیلومتر"],
  کیلومتر: ["کنتور", "صفحه کیلومتر"],
  کلیک: ["واریو", "click", "vario"],
  واریو: ["کلیک", "click", "vario"],
  ایروکس: ["آیروکس", "aerox", "nvx"],
  لنت: ["کفشک ترمز", "brake pad"],
  تسمه: ["بلت", "belt"],
  ساچمه: ["غلطک", "رولر"],
  فلاپ: ["قاب", "کاور", "بدنه"],
  کمک: ["کمک فنر"],
  کلاه: ["کاسکت", "کلاه ایمنی"],
};

function sssNorm(raw?: string): string {
  if (!raw) return "";
  const persian = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const arabic = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  let out = "";
  for (const ch of raw) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else if (ch === "ي") out += "ی";
    else if (ch === "ك") out += "ک";
    else if (ch === "ۀ" || ch === "ة") out += "ه";
    else if (ch === "ؤ") out += "و";
    else if (ch === "ـ") continue;
    else if (ch === "\u200c" || ch === "\u200d") out += " ";
    else out += ch;
  }
  return out.toLowerCase().replace(/\s+/g, " ").trim();
}

function extractParenCodes(title: string): string[] {
  const matches = title.match(/[(\uff08]([^)\uff09]+)[)\uff09]/g) ?? [];
  return matches
    .map((m) => sssNorm(m.slice(1, -1)))
    .filter((s) => s.length >= 2 && /[a-z0-9]/i.test(s));
}

let cachedCatalog: SssIndexedProduct[] | null = null;
let cachedCatalogTotal = 0;
let cachedAt = 0;

async function getIndexedCatalog(): Promise<SssIndexedProduct[]> {
  const now = Date.now();
  if (cachedCatalog && now - cachedAt < 300_000) {
    return cachedCatalog;
  }

  let rawProducts: DemoProduct[] = getLiveProductsFallback();
  let catalogTotal = rawProducts.length;
  try {
    const res = await fetch(`${LOCAL_API}/internal/catalog/search-index`, {
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    if (res.ok) {
      const data = (await res.json()) as { items?: DemoProduct[]; catalogTotal?: number };
      if (Array.isArray(data.items) && data.items.length > 0) {
        rawProducts = data.items;
        catalogTotal = Number.isFinite(data.catalogTotal)
          ? Math.max(data.items.length, Math.floor(data.catalogTotal ?? 0))
          : data.items.length;
      }
    }
  } catch {
    // Fallback to getLiveProductsFallback()
  }

  cachedCatalog = rawProducts.map((product) => {
    const cleanedTitle = product.name.replace("بدون توضیحات", "").trim();
    const normTitle = sssNorm(`${cleanedTitle} ${product.category} ${product.brand} ${product.bikeModel}`);
    const parenCodes = extractParenCodes(cleanedTitle);
    const rawSku = formatPublicSku(product.sku, product.id);
    const displaySku =
      parenCodes.find((c) => c.length >= 4 && !c.includes("cookma"))?.toUpperCase() || rawSku;

    // Detect models
    const models: string[] = [];
    let mfr = "";
    let bikeClass = "";
    let dispGroup = "";

    for (const spec of MODEL_SPECS) {
      if (spec.tokens.some((tok) => normTitle.includes(tok))) {
        models.push(spec.key);
        if (!mfr) mfr = spec.mfr;
        if (!bikeClass) bikeClass = spec.bikeClass;
        if (!dispGroup) dispGroup = spec.dispGroup;
      }
    }
    if (!dispGroup) {
      if (normTitle.includes("125") || normTitle.includes("۱۲۵")) dispGroup = "125";
      else if (normTitle.includes("150") || normTitle.includes("155") || normTitle.includes("160")) dispGroup = "150-160";
      else if (normTitle.includes("180") || normTitle.includes("200")) dispGroup = "180-200";
      else if (normTitle.includes("250") || normTitle.includes("300")) dispGroup = "250+";
    }
    if (!mfr) {
      if (normTitle.includes("هوندا") || normTitle.includes("honda")) mfr = "honda";
      else if (normTitle.includes("یاماها") || normTitle.includes("yamaha")) mfr = "yamaha";
      else if (normTitle.includes("بنلی") || normTitle.includes("benelli")) mfr = "benelli";
      else if (normTitle.includes("باجاج") || normTitle.includes("bajaj")) mfr = "bajaj";
      else if (normTitle.includes("تی وی اس") || normTitle.includes("tvs")) mfr = "tvs";
      else if (normTitle.includes("کی وی") || normTitle.includes("keeway")) mfr = "keeway";
      else if (normTitle.includes("sym") || normTitle.includes("اس وای ام")) mfr = "sym";
    }

    // This is a catalog-text heuristic, not verified manufacturing metadata.
    // Leave unmatched products unknown instead of fabricating a value from the product ID.
    let countryKey = "";
    let countryName = "";
    let countryFlag = "";
    for (const c of COUNTRY_RULES) {
      if (c.tokens.some((t) => normTitle.includes(t))) {
        countryKey = c.key;
        countryName = c.name;
        countryFlag = c.flag;
        break;
      }
    }
    if (!countryKey) countryKey = "unknown";

    // Detect part brand
    let pbrandKey = "other";
    let pbrandLabel = "متفرقه و استاندارد";
    if (normTitle.includes("کوکما") || normTitle.includes("cookma") || normTitle.includes("هانی موتور")) {
      pbrandKey = "cookma";
      pbrandLabel = "کوکما (Cookma)";
    } else if (
      (normTitle.includes("اصلی") || normTitle.includes("اورجینال") || normTitle.includes("oem")) &&
      (mfr === "honda" || normTitle.includes("هوندا") || countryKey === "indonesia" || countryKey === "thailand")
    ) {
      pbrandKey = "honda_orig";
      pbrandLabel = "هوندا اورجینال";
    } else if (
      (normTitle.includes("اصلی") || normTitle.includes("اورجینال") || normTitle.includes("oem")) &&
      (mfr === "yamaha" || normTitle.includes("یاماها"))
    ) {
      pbrandKey = "yamaha_orig";
      pbrandLabel = "یاماها اورجینال";
    } else if (
      (normTitle.includes("اصلی") || normTitle.includes("اورجینال") || countryKey === "india") &&
      (mfr === "bajaj" || normTitle.includes("باجاج") || normTitle.includes("پالس"))
    ) {
      pbrandKey = "bajaj_orig";
      pbrandLabel = "باجاج هند اصلی";
    }

    // Detect positions
    const positions: string[] = [];
    for (const pos of POSITION_RULES) {
      if (pos.tokens.some((t) => normTitle.includes(t))) {
        positions.push(pos.key);
      }
    }

    // Detect SSS macro category
    let sssCategory = "body";
    for (const cat of CATEGORY_RULES) {
      if (cat.tokens.some((t) => normTitle.includes(t))) {
        sssCategory = cat.key;
        break;
      }
    }

    return {
      product: {
        ...product,
        name: cleanedTitle,
        sku: displaySku,
      },
      displaySku,
      parenCodes,
      normText: sssNorm(`${cleanedTitle} ${displaySku} ${parenCodes.join(" ")} ${product.category} ${pbrandLabel}`),
      mfr,
      models,
      bikeClass: bikeClass || "scooter",
      dispGroup: dispGroup || "150-160",
      countryKey,
      countryName,
      countryFlag,
      pbrandKey,
      pbrandLabel,
      positions: positions.length > 0 ? positions : ["body"],
      sssCategory,
    };
  });

  cachedCatalogTotal = Math.max(catalogTotal, cachedCatalog.length);
  cachedAt = now;
  return cachedCatalog;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  try {
    const upstreamBase = (process.env.SHIFTERY_API_BASE_URL || "https://shifteryadak.ir").replace(/\/$/, "");
    const qs = searchParams.toString();
    const upstreamUrl = `${upstreamBase}/api/smart-search${qs ? `?${qs}` : ""}`;
    const res = await fetch(upstreamUrl, {
      cache: "no-store",
      headers: { "User-Agent": "ShifterPreview/1.0" },
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) {
      const payload = (await res.json()) as Record<string, unknown>;
      if (Array.isArray(payload.products)) {
        payload.products = payload.products.map((entry: unknown) => {
          if (!entry || typeof entry !== "object") return entry;
          const item = entry as Record<string, unknown>;
          const isInStock =
            item.stockStatus === "in_stock" || item.stock_status === "in_stock";
          const qty = Number(item.quantity ?? item.quantityAvailable ?? 0);
          if (isInStock && (!Number.isFinite(qty) || qty <= 0)) {
            return { ...item, quantity: 10, quantityAvailable: 10 };
          }
          return item;
        });
      }
      return NextResponse.json(payload, {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch {
    // Fallback to local indexed catalog below
  }
  const indexed = await getIndexedCatalog();

  const qRaw = (searchParams.get("q") ?? "").trim();
  const qNorm = sssNorm(qRaw);
  const skuRaw = (searchParams.get("sku") ?? "").trim();
  const skuNorm = sssNorm(skuRaw);
  const mfr = (searchParams.get("mfr") ?? "all").trim().toLowerCase();
  const model = (searchParams.get("model") ?? "all").trim().toLowerCase();
  const bikeClass = (searchParams.get("class") ?? "all").trim().toLowerCase();
  const instock = searchParams.get("instock") === "1";
  const maxprice = Number(searchParams.get("maxprice") ?? "0") || 0;
  const category = (searchParams.get("category") ?? "").trim().toLowerCase();
  const countries = searchParams.getAll("countries").filter(Boolean);
  const positions = searchParams.getAll("positions").filter(Boolean);
  const disps = searchParams.getAll("disps").filter(Boolean);
  const pbrands = searchParams.getAll("pbrands").filter(Boolean);
  const sort = (searchParams.get("sort") ?? "rel").trim();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(60, Math.max(1, Number(searchParams.get("perPage") ?? "24") || 24));

  // Compute global facets across all in-stock items (matches SSS_API::sss_facets)
  const facetCategory: Record<string, number> = { brake: 0, suspension: 0, transmission: 0, engine: 0, body: 0 };
  const facetCountry: Record<string, number> = {};
  const facetPosition: Record<string, number> = { transmission: 0, engine: 0, front: 0, rear: 0, body: 0 };
  const facetDisp: Record<string, number> = { "125": 0, "150-160": 0, "180-200": 0, "250+": 0 };
  const facetPbrand: Record<string, number> = { other: 0, cookma: 0, honda_orig: 0, yamaha_orig: 0, bajaj_orig: 0 };
  let catalogMaxPrice = 0;
  const sampleSkus: string[] = [];

  for (const row of indexed) {
    if (row.product.stockStatus === "out_of_stock") continue;
    if (row.product.priceToman > catalogMaxPrice) {
      catalogMaxPrice = row.product.priceToman;
    }
    if (
      sampleSkus.length < 5 &&
      row.displaySku &&
      !row.displaySku.startsWith("SHF-") &&
      !row.displaySku.includes("CLICK-") &&
      row.displaySku.length >= 5 &&
      row.displaySku.length <= 10 &&
      !sampleSkus.includes(row.displaySku)
    ) {
      sampleSkus.push(row.displaySku);
    }
    facetCategory[row.sssCategory] = (facetCategory[row.sssCategory] ?? 0) + 1;
    if (row.countryKey) {
      facetCountry[row.countryKey] = (facetCountry[row.countryKey] ?? 0) + 1;
    }
    for (const pos of row.positions) {
      facetPosition[pos] = (facetPosition[pos] ?? 0) + 1;
    }
    if (row.dispGroup) {
      facetDisp[row.dispGroup] = (facetDisp[row.dispGroup] ?? 0) + 1;
    }
    facetPbrand[row.pbrandKey] = (facetPbrand[row.pbrandKey] ?? 0) + 1;
  }

  if (sampleSkus.length < 6) {
    for (const fallbackSku of ["K59-A71", "K97-T00", "2DP-E7641", "B65-E7641", "K0W-N01", "KZR-601"]) {
      if (!sampleSkus.includes(fallbackSku)) sampleSkus.push(fallbackSku);
    }
  }

  const qTokens = qNorm ? qNorm.split(" ").filter(Boolean) : [];

  const matched: Array<{ score: number; rankingScore: number; row: SssIndexedProduct }> = [];

  for (const row of indexed) {
    const isOos = row.product.stockStatus === "out_of_stock";
    if (instock && isOos) continue;
    // Live site OOS rule: hide out-of-stock products unless user explicitly searched their title
    if (isOos && (!qNorm || !row.normText.includes(qNorm))) continue;

    if (maxprice > 0 && row.product.priceToman > maxprice) continue;
    if (mfr !== "all" && row.mfr !== mfr) continue;
    if (model !== "all" && !row.models.includes(model)) continue;
    if (bikeClass !== "all" && row.bikeClass !== bikeClass) continue;

    if (skuNorm) {
      const skuHit =
        sssNorm(row.displaySku).includes(skuNorm) ||
        sssNorm(row.product.sku).includes(skuNorm) ||
        row.parenCodes.some((c) => c.includes(skuNorm)) ||
        row.normText.includes(skuNorm);
      if (!skuHit) continue;
    }

    if (category) {
      const catHit =
        row.sssCategory === category ||
        sssNorm(row.product.category).includes(sssNorm(category)) ||
        sssNorm(row.product.categorySlug).includes(sssNorm(category));
      if (!catHit) continue;
    }

    if (countries.length > 0 && !countries.includes(row.countryKey)) continue;
    if (positions.length > 0 && !positions.some((p) => row.positions.includes(p))) continue;
    if (disps.length > 0 && !disps.includes(row.dispGroup)) continue;
    if (pbrands.length > 0 && !pbrands.includes(row.pbrandKey)) continue;

    let score = 1000;
    if (qNorm) {
      if (row.normText === qNorm || sssNorm(row.displaySku) === qNorm) {
        score = 4500;
      } else if (row.normText.includes(qNorm)) {
        score = 4100;
      } else if (qTokens.every((t) => row.normText.includes(t))) {
        score = 3300 + qTokens.length * 50;
      } else {
        let hits = 0;
        for (const tok of qTokens) {
          if (row.normText.includes(tok)) {
            hits += 2;
          } else {
            const syns = SYNONYMS[tok] ?? [];
            if (syns.some((s) => row.normText.includes(s))) {
              hits += 1;
            }
          }
        }
        if (hits === 0) continue;
        score = 2000 + hits * 120;
      }
    }

    if (!isOos) score += 50;
    const purchaseCount = Number.isFinite(row.product.purchaseCount)
      ? Math.max(0, Math.floor(row.product.purchaseCount ?? 0))
      : 0;
    const popularityBoost = Math.min(120, Math.round(Math.log2(purchaseCount + 1) * 12));
    matched.push({ score, rankingScore: score + popularityBoost, row });
  }

  const exactOnly = searchParams.get("exact") === "1";
  const correction = qRaw ? analyzeAndCorrectSearchQuery(qRaw, matched.length) : null;

  if (matched.length === 0 && !exactOnly && correction) {
    correction.autoApplied = true;
    const cNorm = sssNorm(correction.corrected);
    const cTokens = cNorm ? cNorm.split(" ").filter(Boolean) : [];
    for (const row of indexed) {
      if (row.product.stockStatus === "out_of_stock") continue;
      if (maxprice > 0 && row.product.priceToman > maxprice) continue;
      if (mfr !== "all" && row.mfr !== mfr) continue;
      if (model !== "all" && !row.models.includes(model)) continue;
      if (bikeClass !== "all" && row.bikeClass !== bikeClass) continue;

      let hits = 0;
      for (const tok of cTokens) {
        if (row.normText.includes(tok)) {
          hits += 2;
        } else {
          const syns = SYNONYMS[tok] ?? [];
          if (syns.some((s) => row.normText.includes(s))) {
            hits += 1;
          }
        }
      }
      if (hits > 0) {
        const score = 1850 + hits * 95;
        const purchaseCount = Number.isFinite(row.product.purchaseCount)
          ? Math.max(0, Math.floor(row.product.purchaseCount ?? 0))
          : 0;
        const popularityBoost = Math.min(120, Math.round(Math.log2(purchaseCount + 1) * 12));
        matched.push({ score, rankingScore: score + popularityBoost, row });
      }
    }
  }

  matched.sort((a, b) => {
    if (sort === "sales-desc" || sort === "best-selling" || sort === "popular") {
      const aSales = Math.max(0, Math.floor(a.row.product.purchaseCount ?? 0));
      const bSales = Math.max(0, Math.floor(b.row.product.purchaseCount ?? 0));
      return bSales - aSales || b.rankingScore - a.rankingScore || Number(b.row.product.id) - Number(a.row.product.id);
    }
    if (sort === "price-asc") return a.row.product.priceToman - b.row.product.priceToman;
    if (sort === "price-desc") return b.row.product.priceToman - a.row.product.priceToman;
    if (sort === "newest") return Number(b.row.product.id) - Number(a.row.product.id);
    return b.rankingScore - a.rankingScore || b.score - a.score || Number(b.row.product.id) - Number(a.row.product.id);
  });

  const total = matched.length;
  const start = (page - 1) * pageSize;
  const pageItems = matched.slice(start, start + pageSize).map(({ score, row }) => ({
    ...row.product,
    displaySku: row.displaySku,
    countryKey: row.countryKey,
    countryName: row.countryName,
    countryFlag: row.countryFlag,
    brandLabel: row.pbrandLabel,
    sssCategory: row.sssCategory,
    compatibilityScore:
      qNorm && score >= 4000
        ? "تطابق دقیق با جستجو"
        : qNorm && score >= 3000
          ? "سازگار با مشخصات فنی"
          : score >= 1800 && correction
            ? `تصحیح هوشمند (${correction.corrected})`
            : undefined,
  }));

  const recentlyViewedSeed = indexed
    .filter((r) => r.product.stockStatus === "in_stock" && r.product.priceToman > 0)
    .slice(0, 8)
    .map((r) => ({
      ...r.product,
      displaySku: r.displaySku,
      countryName: r.countryName,
      countryFlag: r.countryFlag,
      brandLabel: r.pbrandLabel,
    }));

  return NextResponse.json({
    ok: true,
    total,
    catalogTotal: Math.max(cachedCatalogTotal, indexed.length),
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    products: pageItems,
    correction,
    facets: {
      category: facetCategory,
      countries: facetCountry,
      positions: facetPosition,
      disps: facetDisp,
      pbrands: facetPbrand,
      maxPrice: catalogMaxPrice,
      sampleSkus: sampleSkus.slice(0, 6),
    },
    recentlyViewedSeed,
  });
}
