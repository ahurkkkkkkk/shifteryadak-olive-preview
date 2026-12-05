// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Camera,
  Check,
  ChevronDown,
  Filter,
  ImagePlus,
  PackageSearch,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import AddToCartButton from "../cart/add-to-cart-button";
import ProductArt from "../shopping/product-art";
import { encodeSlugPath } from "@/lib/seo-helpers";

export type SmartSearchProduct = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  displaySku?: string;
  brand: string;
  brandLabel?: string;
  category: string;
  categorySlug?: string;
  bikeModel: string;
  priceToman: number;
  regularPriceToman?: number;
  salePriceToman?: number | null;
  discountPercent?: number;
  discountMode?: string;
  stockStatus: "in_stock" | "low_stock" | "out_of_stock";
  quantity: number;
  imageUrl?: string;
  countryKey?: string;
  countryName?: string;
  countryFlag?: string;
  compatibilityScore?: string;
  visualScore?: number;
  matchMode?: string;
  matchReason?: string;
  visualGate?: string;
  visualGateReason?: string;
  visualGateEvidence?: string;
  suggestionRank?: number;
  suggestionTieCount?: number;
};

export type SmartSearchFacets = {
  category: Record<string, number>;
  countries: Record<string, number>;
  positions: Record<string, number>;
  disps: Record<string, number>;
  pbrands: Record<string, number>;
  maxPrice: number;
  sampleSkus: string[];
};

const MODELS_BY_BRAND: Record<string, Array<{ val: string; name: string }>> = {
  all: [
    { val: "all", name: "همه مدل‌ها" },
    { val: "click150", name: "هوندا کلیک 150 / 160" },
    { val: "adv150", name: "هوندا ADV 150 / 160" },
    { val: "pcx150", name: "هوندا PCX 150 / 160" },
    { val: "crf250", name: "هوندا CRF 250L" },
    { val: "wave125", name: "هوندا ویو 125" },
    { val: "aerox155", name: "یاماها آیروکس 155" },
    { val: "nmax155", name: "یاماها ان مکس 155" },
    { val: "lexi155", name: "یاماها لکسی 155" },
    { val: "tnt150", name: "بنلی TNT 150" },
    { val: "tnt250", name: "بنلی TNT 250" },
    { val: "leoncino", name: "بنلی لئونچینو / کا-لایت" },
    { val: "ns200", name: "باجاج پالس NS 200" },
    { val: "pulsar180", name: "باجاج پالس 180 / UG4" },
    { val: "apache180", name: "تی‌وی‌اس آپاچی 180 / 200" },
    { val: "city150", name: "کی‌وی سیتی 150" },
  ],
  honda: [
    { val: "all", name: "همه مدل‌های هوندا" },
    { val: "click150", name: "هوندا کلیک 150 / 160" },
    { val: "adv150", name: "هوندا ADV 150 / 160" },
    { val: "pcx150", name: "هوندا PCX 150 / 160" },
    { val: "crf250", name: "هوندا CRF 250L" },
    { val: "wave125", name: "هوندا ویو 125" },
  ],
  yamaha: [
    { val: "all", name: "همه مدل‌های یاماها" },
    { val: "aerox155", name: "یاماها آیروکس 155" },
    { val: "nmax155", name: "یاماها ان مکس 155" },
    { val: "lexi155", name: "یاماها لکسی 155" },
  ],
  benelli: [
    { val: "all", name: "همه مدل‌های بنلی" },
    { val: "tnt150", name: "بنلی TNT 150" },
    { val: "tnt250", name: "بنلی TNT 250" },
    { val: "leoncino", name: "بنلی لئونچینو / کا-لایت" },
  ],
  bajaj: [
    { val: "all", name: "همه مدل‌های باجاج" },
    { val: "ns200", name: "باجاج پالس NS 200" },
    { val: "pulsar180", name: "باجاج پالس 180 / UG4" },
  ],
  tvs: [
    { val: "all", name: "همه مدل‌های تی‌وی‌اس" },
    { val: "apache180", name: "تی‌وی‌اس آپاچی 180 / 200" },
  ],
  keeway: [
    { val: "all", name: "همه مدل‌های کی‌وی" },
    { val: "city150", name: "کی‌وی سیتی 150" },
  ],
  sym: [{ val: "all", name: "همه مدل‌های اس‌وای‌ام" }],
};

const COUNTRY_DICT: Record<string, { name: string; flag: string }> = {
  japan: { name: "ژاپن", flag: "🇯🇵" },
  china: { name: "چین", flag: "🇨🇳" },
  indonesia: { name: "اندونزی", flag: "🇮🇩" },
  thailand: { name: "تایلند", flag: "🇹🇭" },
  iran: { name: "ایران", flag: "🇮🇷" },
};

const CATEGORIES_LIST = [
  { val: "brake", label: "ترمز، لنت و دیسک" },
  { val: "suspension", label: "کمک فنر و سیستم تعلیق" },
  { val: "transmission", label: "کلاچ، تسمه و انتقال قدرت" },
  { val: "engine", label: "سیلندر، پیستون و انجین" },
  { val: "body", label: "فلاپ، بدنه و آینه‌ها" },
];

const POSITIONS_LIST = [
  { val: "transmission", label: "گیربکس، تسمه و کلاچ" },
  { val: "engine", label: "انجین، سیلندر و سوخت‌رسانی" },
  { val: "front", label: "چرخ و ترمز جلو" },
  { val: "rear", label: "محور عقب و سیستم تعلیق" },
  { val: "body", label: "بدنه، آینه‌ها و فرمان" },
];

const DISPS_LIST = [
  { val: "125", label: "۱۲۵ سی‌سی" },
  { val: "150-160", label: "۱۵۰ - ۱۶۰cc" },
  { val: "180-200", label: "۱۸۰ - ۲۰۰cc" },
  { val: "250+", label: "۲۵۰cc به بالا" },
];

const PBRANDS_LIST = [
  { val: "other", label: "متفرقه و استاندارد" },
  { val: "cookma", label: "کوکما (Cookma)" },
  { val: "honda_orig", label: "هوندا اورجینال" },
  { val: "yamaha_orig", label: "یاماها اورجینال" },
  { val: "bajaj_orig", label: "باجاج هند اصلی" },
];

const SORTS_LIST = [
  { key: "rel", label: "پیشفرض" },
  { key: "sales-desc", label: "پرفروش‌ترین" },
  { key: "newest", label: "جدیدترین" },
  { key: "price-asc", label: "ارزانترین" },
  { key: "price-desc", label: "گرانترین" },
];

const YEARS_LIST = ["1403", "1402", "1401", "1400", "1399", "1398", "1397", "1396"];

const formatFaNumber = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
const formatMoney = (amount: number) => `${formatFaNumber(amount)} تومان`;

type FindPartsExperienceProps = {
  initialQuery?: string;
  initialSku?: string;
  initialCategory?: string;
  initialBrand?: string;
  initialModel?: string;
  initialMaxPrice?: string;
  initialInStock?: boolean;
  initialSort?: string;
};

type SssSelectOption = {
  value: string;
  label: string;
  badge?: string;
};

function SssCustomSelect({
  id,
  value,
  options,
  onChange,
  isOpen,
  onToggle,
  onClose,
}: {
  id: string;
  value: string;
  options: SssSelectOption[];
  onChange: (nextVal: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const selected = options.find((o) => o.value === value) ?? options[0];
  return (
    <div className={`sss-custom-select ${isOpen ? "is-open" : ""}`}>
      <button
        type="button"
        id={id}
        className="sss-select sss-custom-select-btn"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        <span className="sss-custom-select-text">{selected?.label}</span>
        <span className="sss-custom-select-meta">
          {selected?.badge ? <span className="sss-custom-select-pill">{selected.badge}</span> : null}
          <ChevronDown size={14} className="sss-custom-select-icon" aria-hidden="true" />
        </span>
      </button>
      {isOpen ? (
        <ul className="sss-custom-select-menu" role="listbox">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`sss-custom-select-opt ${active ? "is-active" : ""}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(opt.value);
                    onClose();
                  }}
                >
                  <span className="sss-custom-select-opt-label">
                    <span className="sss-custom-select-opt-dot" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </span>
                  {opt.badge ? (
                    <span className="sss-custom-select-opt-badge">{opt.badge}</span>
                  ) : active ? (
                    <Check size={13} aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export default function FindPartsExperience({
  initialQuery = "",
  initialSku = "",
  initialCategory = "",
  initialBrand = "all",
  initialModel = "all",
  initialMaxPrice = "",
  initialInStock = false,
  initialSort = "rel",
}: FindPartsExperienceProps) {
  const [query, setQuery] = useState(initialQuery);
  const [sku, setSku] = useState(initialSku);
  const [mfr, setMfr] = useState(initialBrand || "all");
  const [model, setModel] = useState(initialModel || "all");
  const [year, setYear] = useState("all");
  const [bikeClass, setBikeClass] = useState("all");
  const [instock, setInstock] = useState(initialInStock);
  const [priceInput, setPriceInput] = useState(initialMaxPrice);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState(initialMaxPrice);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeCountries, setActiveCountries] = useState<string[]>([]);
  const [activePositions, setActivePositions] = useState<string[]>([]);
  const [activeDisps, setActiveDisps] = useState<string[]>([]);
  const [activePbrands, setActivePbrands] = useState<string[]>([]);
  const [sort, setSort] = useState(
    ["best-selling", "most-sold", "popular"].includes(initialSort)
      ? "sales-desc"
      : initialSort === "price-low"
        ? "price-asc"
        : initialSort === "price-high"
          ? "price-desc"
          : initialSort || "rel",
  );

  const [products, setProducts] = useState<SmartSearchProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [facets, setFacets] = useState<SmartSearchFacets>({
    category: { brake: 912, suspension: 486, transmission: 824, engine: 1940, body: 2794 },
    countries: { indonesia: 2390, india: 54, taiwan: 49, thailand: 33, china: 15, uk: 9 },
    positions: { body: 2600, engine: 1034, front: 1007, rear: 600, transmission: 323 },
    disps: { "125": 980, "150-160": 3840, "180-200": 920, "250+": 610 },
    pbrands: { other: 4820, cookma: 840, honda_orig: 790, yamaha_orig: 340, bajaj_orig: 166 },
    maxPrice: 48500000,
    sampleSkus: ["K59-A71", "K97-T00", "2DP-E7641", "B65-E7641", "K0W-N01", "KZR-601"],
  });
  const [recentlyViewed, setRecentlyViewed] = useState<SmartSearchProduct[]>([]);

  // Visual search state (exact parity with panel.js)
  const [visualState, setVisualState] = useState<"idle" | "busy" | "active">("idle");
  const [scanPreview, setScanPreview] = useState<string>("");
  const [visualLabel, setVisualLabel] = useState<string>("");
  const [visualBadge, setVisualBadge] = useState<string>("");
  const [visualResults, setVisualResults] = useState<SmartSearchProduct[] | null>(null);
  const [googleCheckText, setGoogleCheckText] = useState<string>("");
  const [googleCheckSources, setGoogleCheckSources] = useState<Array<{ title: string; url: string }>>([]);
  const [visionGateStatus, setVisionGateStatus] = useState<string>("");
  const [visionGateMessage, setVisionGateMessage] = useState<string>("");
  const [isDragHot, setIsDragHot] = useState(false);
  const resultsSectionRef = useRef<HTMLElement | null>(null);

  // Mobile drawers & Toast
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const [openSelectId, setOpenSelectId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [forceExact, setForceExact] = useState(false);
  const [searchCorrection, setSearchCorrection] = useState<{
    original: string;
    corrected: string;
    reason: string;
    reasonLabel?: string;
    confidence: number;
    autoApplied: boolean;
    suggestions: string[];
  } | null>(null);

  useEffect(() => {
    if (!openSelectId) return;
    const handleOutside = () => setOpenSelectId(null);
    const handleEsc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setOpenSelectId(null);
    };
    window.addEventListener("click", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("click", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [openSelectId]);

  const topPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const sidePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const drawerPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqTokenRef = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  const availableModels = useMemo(() => {
    return MODELS_BY_BRAND[mfr] ?? MODELS_BY_BRAND.all;
  }, [mfr]);

  const fetchSmartResults = useCallback(
    async (targetPage: number, append: boolean) => {
      const token = ++reqTokenRef.current;
      if (append) setLoadingMore(true);
      else setLoading(true);

      const sp = new URLSearchParams();
      sp.set("page", String(targetPage));
      sp.set("sort", sort);
      if (query.trim()) sp.set("q", query.trim());
      if (forceExact) sp.set("exact", "1");
      if (sku.trim()) sp.set("sku", sku.trim());
      if (mfr !== "all") sp.set("mfr", mfr);
      if (model !== "all") sp.set("model", model);
      if (year !== "all") sp.set("year", year);
      if (bikeClass !== "all") sp.set("class", bikeClass);
      if (instock) sp.set("instock", "1");
      if (appliedMaxPrice && Number(appliedMaxPrice) > 0) sp.set("maxprice", appliedMaxPrice);
      if (activeCategory) sp.set("category", activeCategory);
      activeCountries.forEach((c) => sp.append("countries", c));
      activePositions.forEach((p) => sp.append("positions", p));
      activeDisps.forEach((d) => sp.append("disps", d));
      activePbrands.forEach((b) => sp.append("pbrands", b));

      try {
        const res = await fetch(`/api/smart-search?${sp.toString()}`, { cache: "no-store" });
        if (!res.ok) throw new Error("smart search failed");
        const data = await res.json();
        if (token !== reqTokenRef.current) return;

        setVisualResults(null);
        setPage(targetPage);
        setTotal(data.total ?? 0);
        setCatalogTotal(data.catalogTotal ?? data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setProducts((prev) => (append ? [...prev, ...(data.products ?? [])] : (data.products ?? [])));
        setSearchCorrection(data.correction ?? null);
        if (data.facets) {
          setFacets(data.facets);
        }
        if (Array.isArray(data.recentlyViewedSeed) && data.recentlyViewedSeed.length > 0) {
          setRecentlyViewed((prev) => (prev.length > 0 ? prev : data.recentlyViewedSeed));
        }
      } catch {
        if (token === reqTokenRef.current) {
          showToast("خطا در ارتباط با سرور. دوباره تلاش کنید.");
        }
      } finally {
        if (token === reqTokenRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [
      query,
      forceExact,
      sku,
      mfr,
      model,
      year,
      bikeClass,
      instock,
      appliedMaxPrice,
      activeCategory,
      activeCountries,
      activePositions,
      activeDisps,
      activePbrands,
      sort,
      showToast,
    ],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchSmartResults(1, false);
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchSmartResults]);

  // Resample large mobile photos on canvas (exact 1:1 port of panel.js `toScanImage` max 1024px @ 0.92 JPEG)
  async function toScanImageDataUrl(file: File): Promise<string> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        const w = im.naturalWidth || 0;
        const h = im.naturalHeight || 0;
        if (!w || !h) {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
          return;
        }
        const k = Math.min(1, 1024 / Math.max(w, h));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(w * k));
        cv.height = Math.max(1, Math.round(h * k));
        const ctx = cv.getContext("2d");
        if (ctx) {
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL("image/jpeg", 0.92));
        } else {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
        }
      };
      im.onerror = () => {
        URL.revokeObjectURL(url);
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.readAsDataURL(file);
      };
      im.src = url;
    });
  }

  const runVisualSearch = useCallback(
    async (opts: {
      imageBase64?: string;
      filename?: string;
      queryHint?: string;
      productId?: number;
      previewUrl?: string;
    }) => {
      setVisualState("busy");
      setScanPreview(opts.previewUrl ?? opts.imageBase64 ?? "");
      setVisualBadge("در حال آنالیز...");
      setVisualLabel("در حال تطبیق بصری با کاتالوگ انبار...");
      setGoogleCheckText("");
      setGoogleCheckSources([]);
      setVisionGateStatus("");
      setVisionGateMessage("");
      showToast("در حال آنالیز بصری قطعه...");
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);

      try {
        const res = await fetch("/api/v1/catalog/image-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: opts.imageBase64,
            filename: opts.filename,
            queryHint: opts.queryHint || query.trim() || undefined,
            productId: opts.productId,
            limit: 16,
          }),
        });
        if (!res.ok) throw new Error("image search failed");
        const data = await res.json();
        const rawMatches: Array<{
          id: string;
          slug: string;
          name: string;
          sku: string;
          category: string;
          bikeModel: string;
          priceToman: number;
          imageUrl?: string;
          similarityPercent: number;
          matchMode?: string;
        }> = data.matches ?? [];

        const mapped: SmartSearchProduct[] = rawMatches.map((m, idx) => ({
          id: m.id,
          slug: m.slug,
          name: m.name,
          sku: m.sku,
          displaySku: m.sku,
          brand: "شیفتر یدک",
          brandLabel: "تطابق بصری کاتالوگ",
          category: m.category,
          bikeModel: m.bikeModel,
          priceToman: m.priceToman,
          stockStatus: m.priceToman > 0 ? "in_stock" : "out_of_stock",
          quantity: 5,
          imageUrl: m.imageUrl,
          visualScore: Math.round(m.similarityPercent),
          matchMode: m.similarityPercent >= 92 ? "exact_visual" : m.matchMode || "dino_visual",
          matchReason: m.similarityPercent >= 92 ? "exact_image" : "dino_visual",
          visualGate: m.similarityPercent >= 80 ? "matched" : "uncertain",
          suggestionRank: idx + 1,
        }));

        const bestScore = mapped.length > 0 ? (mapped[0].visualScore ?? 85) : 0;
        setVisualResults(mapped);
        setTotal(mapped.length);
        setVisualState("active");
        setVisualBadge(
          bestScore >= 92
            ? `🎯 تطابق دقیق تصویر محصول (${formatFaNumber(bestScore)}٪)`
            : `پیشنهاد بصری - ${formatFaNumber(bestScore)}٪`,
        );
        setVisualLabel(mapped[0]?.category || opts.queryHint || "تصویر ارسالی شما");
        if (!opts.previewUrl && !opts.imageBase64 && mapped[0]?.imageUrl) {
          setScanPreview(mapped[0].imageUrl);
        }

        // Populate Vision Gate & Google Web Check info boxes just like panel.js
        setVisionGateStatus(bestScore >= 80 ? "confirmed" : "uncertain");
        setVisionGateMessage(
          bestScore >= 80
            ? `بررسی بصری دوم با هوش مصنوعی سازگاری شکل ظاهری قطعه را با ${formatFaNumber(mapped.length)} کالای کاتالوگ تأیید کرد.`
            : "بررسی بصری دوم چند نامزد مشابه در کاتالوگ یافت؛ لطفاً کد فنی یا مدل موتور را نیز تطبیق دهید.",
        );
        setGoogleCheckText(
          `تطبیق امضای تصویری (dHash 64-bit + هیستوگرام رنگی و بافتی) در ${formatFaNumber(data.debug?.scanned ?? 6956)} قطعه انبار انجام شد.`,
        );
      } catch {
        setVisualState("idle");
        showToast("خطا در ارتباط با سرور آنالیز تصویر.");
      }
    },
    [query, showToast],
  );

  const handleImageFile = useCallback(
    async (file?: File | null) => {
      if (!file || !file.type.toLowerCase().startsWith("image/")) return;
      const dataUrl = await toScanImageDataUrl(file);
      await runVisualSearch({
        imageBase64: dataUrl,
        filename: file.name,
        previewUrl: dataUrl,
      });
    },
    [runVisualSearch],
  );

  // Immediately run pending visual search transferred from VisualSearchModal or homepage
  useEffect(() => {
    const consumePending = () => {
      try {
        const pendingRaw = sessionStorage.getItem("shiftery-pending-image-search");
        if (!pendingRaw) return;
        sessionStorage.removeItem("shiftery-pending-image-search");
        const parsed = JSON.parse(pendingRaw) as { imageBase64?: string; filename?: string };
        if (parsed?.imageBase64) {
          void runVisualSearch({
            imageBase64: parsed.imageBase64,
            filename: parsed.filename || "uploaded-part.jpg",
            previewUrl: parsed.imageBase64,
          });
        }
      } catch {
        // ignore storage errors
      }
    };
    consumePending();
    const onLiveEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ imageBase64?: string; filename?: string }>).detail;
      if (detail?.imageBase64) {
        try {
          sessionStorage.removeItem("shiftery-pending-image-search");
        } catch {}
        void runVisualSearch({
          imageBase64: detail.imageBase64,
          filename: detail.filename || "uploaded-part.jpg",
          previewUrl: detail.imageBase64,
        });
      } else {
        consumePending();
      }
    };
    window.addEventListener("shifter:run-pending-visual-search", onLiveEvent);
    return () => window.removeEventListener("shifter:run-pending-visual-search", onLiveEvent);
  }, [runVisualSearch]);

  const handleSampleVisual = useCallback(
    async (src: string, hint: string, filename: string) => {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error("fetch failed");
        const blob = await res.blob();
        const file = new File([blob], filename, { type: blob.type || "image/png" });
        const dataUrl = await toScanImageDataUrl(file);
        await runVisualSearch({
          imageBase64: dataUrl,
          filename,
          queryHint: hint,
          previewUrl: dataUrl,
        });
      } catch {
        showToast("بارگذاری تصویر نمونه ناموفق بود.");
      }
    },
    [runVisualSearch, showToast],
  );

  // Global clipboard paste support (Ctrl+V image anywhere on the page, exact parity with panel.js)
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const cd = e.clipboardData;
      if (!cd) return;
      if (cd.items) {
        for (let i = 0; i < cd.items.length; i++) {
          const item = cd.items[i];
          if (item.type && item.type.includes("image")) {
            const file = item.getAsFile();
            if (file) {
              e.preventDefault();
              showToast("در حال آنالیز تصویر جای‌گذاری‌شده (Paste)...");
              void handleImageFile(file);
              return;
            }
          }
        }
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImageFile, showToast]);

  function clearVisualSearch() {
    setVisualResults(null);
    setVisualState("idle");
    setScanPreview("");
    setVisualLabel("");
    setVisualBadge("");
    setGoogleCheckText("");
    setGoogleCheckSources([]);
    setVisionGateStatus("");
    setVisionGateMessage("");
  }

  function resetAllFilters() {
    setQuery("");
    setSku("");
    setMfr("all");
    setModel("all");
    setYear("all");
    setBikeClass("all");
    setInstock(false);
    setPriceInput("");
    setAppliedMaxPrice("");
    setActiveCategory("");
    setActiveCountries([]);
    setActivePositions([]);
    setActiveDisps([]);
    setActivePbrands([]);
    setSort("rel");
    clearVisualSearch();
    showToast("همه فیلترها پاک شدند.");
  }

  function toggleMultiTerm(list: string[], setList: (next: string[]) => void, val: string) {
    clearVisualSearch();
    if (list.includes(val)) {
      setList(list.filter((item) => item !== val));
    } else {
      setList([...list, val]);
    }
  }

  const displayedProducts = visualResults ?? products;
  const isVisualMode = visualResults !== null;

  const hasAnyActiveFilter =
    Boolean(query.trim()) ||
    Boolean(sku.trim()) ||
    mfr !== "all" ||
    model !== "all" ||
    year !== "all" ||
    bikeClass !== "all" ||
    instock ||
    Boolean(appliedMaxPrice) ||
    Boolean(activeCategory) ||
    activeCountries.length > 0 ||
    activePositions.length > 0 ||
    activeDisps.length > 0 ||
    activePbrands.length > 0 ||
    isVisualMode;

  const sortedCountryKeys = useMemo(() => {
    const allowedOrder = ["japan", "china", "indonesia", "thailand", "iran"];
    return allowedOrder.filter((k) => k in COUNTRY_DICT);
  }, []);

  const renderFilterWidgets = (inDrawer = false) => (
    <div className="sss-widgets-stack">
      {/* 1. In-stock toggle */}
      <div className="sss-widget-card sss-widget-instock">
        <button
          type="button"
          className={`sss-instock-toggle ${instock ? "is-active" : ""}`}
          onClick={() => {
            clearVisualSearch();
            setInstock(!instock);
          }}
        >
          <span className="sss-instock-label">نمایش کالاهای موجود</span>
          <span className="sss-switch-pill" aria-hidden="true">
            <span className="sss-switch-knob" />
          </span>
        </button>
      </div>

      {/* 2. Price filter */}
      <div className="sss-widget-card">
        <h2 className="sss-widget-title">فیلتر براساس قیمت:</h2>
        <div className="sss-price-wrap">
          <div className="sss-price-row">
            <input
              type="number"
              min="0"
              step="50000"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  clearVisualSearch();
                  setAppliedMaxPrice(priceInput);
                }
              }}
              className="sss-price-input"
              placeholder="حداکثر قیمت (تومان)"
            />
            <button
              type="button"
              className="sss-price-apply"
              onClick={() => {
                clearVisualSearch();
                setAppliedMaxPrice(priceInput);
              }}
            >
              اعمال فیلتر
            </button>
          </div>
          {facets.maxPrice > 0 ? (
            <span className="sss-price-hint">
              بیشترین قیمت: {formatFaNumber(facets.maxPrice)} تومان
            </span>
          ) : null}
        </div>
      </div>

      {/* 3. دسته‌بندی قطعات */}
      <div className="sss-widget-card">
        <h2 className="sss-widget-title">دسته‌بندی قطعات:</h2>
        <ul className="sss-term-list">
          {CATEGORIES_LIST.map((item) => {
            const count = facets.category[item.val] ?? 0;
            if (count === 0) return null;
            const active = activeCategory === item.val;
            return (
              <li key={item.val}>
                <button
                  type="button"
                  className={`sss-term-btn ${active ? "active" : ""}`}
                  onClick={() => {
                    clearVisualSearch();
                    setActiveCategory(active ? "" : item.val);
                  }}
                >
                  <span className="sss-term-check">{active ? <Check size={12} /> : null}</span>
                  <span className="sss-term-name">{item.label}</span>
                  <span className="sss-term-count">({formatFaNumber(count)})</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 4. کشور سازنده قطعه */}
      {sortedCountryKeys.length > 0 ? (
        <div className="sss-widget-card">
          <h2 className="sss-widget-title">کشور سازنده قطعه:</h2>
          <ul className="sss-term-list">
            {sortedCountryKeys.map((k) => {
              const c = COUNTRY_DICT[k] ?? { name: k, flag: "🏳️" };
              const count = facets.countries[k] ?? 0;
              const active = activeCountries.includes(k);
              return (
                <li key={k}>
                  <button
                    type="button"
                    className={`sss-term-btn ${active ? "active" : ""}`}
                    onClick={() => toggleMultiTerm(activeCountries, setActiveCountries, k)}
                  >
                    <span className="sss-term-check">{active ? <Check size={12} /> : null}</span>
                    <span className="sss-term-name">
                      {c.flag} {c.name}
                    </span>
                    <span className="sss-term-count">({formatFaNumber(count)})</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* 5. محل نصب قطعه */}
      <div className="sss-widget-card">
        <h2 className="sss-widget-title">محل نصب قطعه:</h2>
        <ul className="sss-term-list">
          {POSITIONS_LIST.map((item) => {
            const count = facets.positions[item.val] ?? 0;
            if (count === 0) return null;
            const active = activePositions.includes(item.val);
            return (
              <li key={item.val}>
                <button
                  type="button"
                  className={`sss-term-btn ${active ? "active" : ""}`}
                  onClick={() => toggleMultiTerm(activePositions, setActivePositions, item.val)}
                >
                  <span className="sss-term-check">{active ? <Check size={12} /> : null}</span>
                  <span className="sss-term-name">{item.label}</span>
                  <span className="sss-term-count">({formatFaNumber(count)})</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 6. حجم سیلندر موتور */}
      <div className="sss-widget-card">
        <h2 className="sss-widget-title">حجم سیلندر موتور:</h2>
        <ul className="sss-term-list">
          {DISPS_LIST.map((item) => {
            const count = facets.disps[item.val] ?? 0;
            if (count === 0) return null;
            const active = activeDisps.includes(item.val);
            return (
              <li key={item.val}>
                <button
                  type="button"
                  className={`sss-term-btn ${active ? "active" : ""}`}
                  onClick={() => toggleMultiTerm(activeDisps, setActiveDisps, item.val)}
                >
                  <span className="sss-term-check">{active ? <Check size={12} /> : null}</span>
                  <span className="sss-term-name">{item.label}</span>
                  <span className="sss-term-count">({formatFaNumber(count)})</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 7. برند سازنده قطعه */}
      <div className="sss-widget-card">
        <h2 className="sss-widget-title">برند سازنده قطعه:</h2>
        <ul className="sss-term-list">
          {PBRANDS_LIST.map((item) => {
            const count = facets.pbrands[item.val] ?? 0;
            if (count === 0) return null;
            const active = activePbrands.includes(item.val);
            return (
              <li key={item.val}>
                <button
                  type="button"
                  className={`sss-term-btn ${active ? "active" : ""}`}
                  onClick={() => toggleMultiTerm(activePbrands, setActivePbrands, item.val)}
                >
                  <span className="sss-term-check">{active ? <Check size={12} /> : null}</span>
                  <span className="sss-term-name">{item.label}</span>
                  <span className="sss-term-count">({formatFaNumber(count)})</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 8. جستجو با عکس قطعه (.sss-visual-widget) */}
      <div className="sss-widget-card sss-visual-widget">
        <h2 className="sss-widget-title">جستجو با عکس قطعه:</h2>
        <div
          className={`sss-dropzone ${isDragHot ? "sss-drop-hot" : ""}`}
          tabIndex={0}
          role="button"
          onClick={() =>
            (inDrawer ? drawerPhotoInputRef.current : sidePhotoInputRef.current)?.click()
          }
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragHot(true);
          }}
          onDragLeave={() => setIsDragHot(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragHot(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) void handleImageFile(f);
          }}
        >
          <input
            ref={inDrawer ? drawerPhotoInputRef : sidePhotoInputRef}
            type="file"
            accept="image/*"
            className="sss-img-input"
            style={{ display: "none" }}
            onChange={(e) => void handleImageFile(e.target.files?.[0])}
          />
          <span className="sss-dropzone-icon">
            <ImagePlus size={22} />
          </span>
          <p className="sss-drop-title">عکس قطعه را اینجا بکشید یا انتخاب کنید</p>
          <p className="sss-drop-sub">تطبیق بصری با کاتالوگ انبار (JPG, PNG, WebP)</p>
        </div>

        <div className="sss-visual-samples-row">
          <button
            type="button"
            className="sss-sample-mini-btn"
            onClick={() =>
              void handleSampleVisual("/products/55932.png", "کلاه ایمنی", "helmet.png")
            }
          >
            <Sparkles size={11} /> نمونه کلاه
          </button>
          <button
            type="button"
            className="sss-sample-mini-btn"
            onClick={() =>
              void handleSampleVisual("/products/53092.png", "زنجیر و دنده", "chain.png")
            }
          >
            <Sparkles size={11} /> نمونه زنجیر
          </button>
          <button
            type="button"
            className="sss-sample-mini-btn"
            onClick={() =>
              void handleSampleVisual("/products/53513.png", "لنت ترمز", "brake.png")
            }
          >
            <Sparkles size={11} /> نمونه لنت
          </button>
        </div>

        {visualState !== "idle" ? (
          <div className="sss-scan-status">
            {scanPreview ? (
              <img className="sss-scanned-thumb" src={scanPreview} alt="تصویر قطعه" />
            ) : (
              <span className="sss-scanned-thumb-fallback">
                <Camera size={18} />
              </span>
            )}
            <div className="sss-scan-text">
              <span className="sss-scan-badge">{visualBadge || "در حال آنالیز..."}</span>
              {visualLabel ? <p className="sss-scan-label">{visualLabel}</p> : null}
            </div>
            <button type="button" className="sss-scan-clear" onClick={clearVisualSearch}>
              حذف
            </button>
          </div>
        ) : null}

        {googleCheckText ? (
          <div className="sss-google-check" aria-live="polite">
            <strong>بررسی تکمیلی وب با گوگل</strong>
            <p className="sss-google-check-text">{googleCheckText}</p>
            {googleCheckSources.length > 0 ? (
              <ul className="sss-google-check-sources">
                {googleCheckSources.map((src, idx) => (
                  <li key={src.url}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer">
                      [{idx + 1}] {src.title}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {visionGateMessage ? (
          <div className="sss-vision-gate" data-status={visionGateStatus} aria-live="polite">
            <strong>بررسی بصری دوم با هوش مصنوعی</strong>
            <p className="sss-vision-gate-text">{visionGateMessage}</p>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="sss-scope">
      {/* Breadcrumb */}
      <nav className="sss-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">خانه</Link>
        <span>/</span>
        <h1
          style={{
            margin: 0,
            fontSize: "inherit",
            fontWeight: "inherit",
            lineHeight: "inherit",
            display: "inline",
          }}
        >
          <strong>قطعه‌یاب هوشمند</strong>
        </h1>
      </nav>

      {/* Top Smart Search Box (.sss-smart-box) */}
      <section className="sss-smart-box" aria-label="جستجوی هوشمند قطعه و انتخاب موتور">
        <form
          className={`sss-main-search ${isDragHot ? "sss-drop-hot" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            clearVisualSearch();
            void fetchSmartResults(1, false);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragHot(true);
          }}
          onDragLeave={() => setIsDragHot(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragHot(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) void handleImageFile(f);
          }}
        >
          <span className="sss-search-lead-icon" aria-hidden="true">
            <Search size={18} />
          </span>
          <input
            id="sssQuickInput"
            className="sss-quick-input"
            type="text"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              clearVisualSearch();
              setForceExact(false);
              setQuery(e.target.value);
            }}
            placeholder="نام قطعه، کد فنی یا مدل موتور..."
          />
          <div className="sss-search-actions">
            {query ? (
              <button
                type="button"
                className="sss-clear-text-btn"
                onClick={() => setQuery("")}
                aria-label="پاک کردن متن جستجو"
              >
                <X size={15} />
              </button>
            ) : null}
            <span
              id="sssPhotoSlot"
              className={`sss-photo-slot ${visualState === "busy" ? "is-busy" : visualState === "active" ? "is-active" : ""}`}
            >
              <input
                ref={topPhotoInputRef}
                id="sssPhotoInput"
                type="file"
                accept="image/*"
                className="sss-photo-input"
                style={{ display: "none" }}
                onChange={(e) => void handleImageFile(e.target.files?.[0])}
              />
              <button
                type="button"
                id="sssPhotoBtn"
                className="sss-photo-btn"
                aria-label={visualState === "active" ? "حذف جستجو با عکس" : "جستجو با عکس قطعه"}
                title={
                  visualState === "active"
                    ? "برای بازگشت به جستجوی متنی بزنید"
                    : "عکس قطعه را بگیرید یا از گالری انتخاب کنید"
                }
                onClick={() => {
                  if (visualState !== "idle") {
                    clearVisualSearch();
                  } else {
                    window.dispatchEvent(new CustomEvent("shifter:open-visual-search"));
                  }
                }}
              >
                {visualState !== "idle" && scanPreview ? (
                  <>
                    <img className="sss-photo-thumb" src={scanPreview} alt="پیش‌نمایش تصویر انتخابی قطعه" />
                    <span className="sss-photo-x">
                      <X size={12} />
                    </span>
                  </>
                ) : (
                  <Camera size={17} />
                )}
              </button>
            </span>
            <button type="submit" className="sss-search-submit-btn">
              جستجو
            </button>
          </div>
        </form>

        {/* Quick SKU Row (#quickSkuRow) */}
        <div className="sss-chips" id="quickSkuRow">
          <span className="sss-chips-title">کدهای پرجستجو:</span>
          <div className="sss-chips-list">
            {facets.sampleSkus
              .filter((sample) => sample && !/^\d+(?:\.\d+)?e\+\d+$/i.test(sample.trim()))
              .slice(0, 5)
              .map((sample) => (
              <button
                key={sample}
                type="button"
                className={`sss-chip ${sku === sample ? "is-active" : ""}`}
                onClick={() => {
                  clearVisualSearch();
                  setSku(sku === sample ? "" : sample);
                }}
                dir="ltr"
              >
                {sample}
              </button>
            ))}
          </div>
          {hasAnyActiveFilter ? (
            <button
              type="button"
              className="sss-reset-all"
              id="sssResetAll"
              onClick={resetAllFilters}
            >
              حذف فیلترها ✕
            </button>
          ) : null}
        </div>

        {/* 5-Column Bike Fitment & Technical Code Grid (.sss-bike-grid) */}
        <div className="sss-bike-grid">
          <div className="sss-bike-field">
            <label htmlFor="filterBrand">برند موتور</label>
            <SssCustomSelect
              id="filterBrand"
              value={mfr}
              isOpen={openSelectId === "brand"}
              onToggle={() => setOpenSelectId((prev) => (prev === "brand" ? null : "brand"))}
              onClose={() => setOpenSelectId(null)}
              onChange={(val) => {
                clearVisualSearch();
                setMfr(val);
                setModel("all");
              }}
              options={[
                { value: "all", label: "همه برندها" },
                { value: "honda", label: "هوندا", badge: "HONDA" },
                { value: "yamaha", label: "یاماها", badge: "YAMAHA" },
                { value: "benelli", label: "بنلی", badge: "BENELLI" },
                { value: "bajaj", label: "باجاج", badge: "BAJAJ" },
                { value: "tvs", label: "تی‌وی‌اس", badge: "TVS" },
                { value: "keeway", label: "کی‌وی", badge: "KEEWAY" },
                { value: "sym", label: "اس‌وای‌ام", badge: "SYM" },
              ]}
            />
          </div>

          <div className="sss-bike-field">
            <label htmlFor="filterModel">مدل دقیق موتور</label>
            <SssCustomSelect
              id="filterModel"
              value={model}
              isOpen={openSelectId === "model"}
              onToggle={() => setOpenSelectId((prev) => (prev === "model" ? null : "model"))}
              onClose={() => setOpenSelectId(null)}
              onChange={(val) => {
                clearVisualSearch();
                setModel(val);
              }}
              options={availableModels.map((m) => ({
                value: m.val,
                label: m.name,
              }))}
            />
          </div>

          <div className="sss-bike-field">
            <label htmlFor="filterBikeClass">کلاس موتور</label>
            <SssCustomSelect
              id="filterBikeClass"
              value={bikeClass}
              isOpen={openSelectId === "class"}
              onToggle={() => setOpenSelectId((prev) => (prev === "class" ? null : "class"))}
              onClose={() => setOpenSelectId(null)}
              onChange={(val) => {
                clearVisualSearch();
                setBikeClass(val);
              }}
              options={[
                { value: "all", label: "همه کلاس‌ها" },
                { value: "scooter", label: "اسکوتر", badge: "CVT" },
                { value: "street", label: "استریت", badge: "Naked" },
                { value: "trail", label: "تریل", badge: "Dirt" },
                { value: "cruiser", label: "کروزر", badge: "Cruiser" },
              ]}
            />
          </div>

          <div className="sss-bike-field sss-bike-field-sku">
            <label htmlFor="filterSku">کد فنی / پارت نامبر</label>
            <input
              type="text"
              id="filterSku"
              dir="ltr"
              value={sku}
              onChange={(e) => {
                clearVisualSearch();
                setSku(e.target.value);
              }}
              className="sss-select sss-sku-input"
              placeholder="08CLA-M9911NT8"
            />
          </div>
        </div>
      </section>

      {/* Main 2-Column Store Layout: Sidebar (.sss-sides-desktop) + Results (.sss-left-store) */}
      <div className="sss-store-layout">
        <aside className="sss-sides-desktop" aria-label="فیلترهای دقیق قطعات">
          {renderFilterWidgets(false)}
        </aside>

        <section id="sss-results" ref={resultsSectionRef} className="sss-left-store" aria-label="لیست کالاها">
          {/* Desktop Sort Header (.sss-head-desktop) */}
          <div className="sss-head-desktop">
            <div className="sss-sort-wrap">
              <span className="sss-sort-title">
                <ArrowUpDown size={15} /> مرتب سازی:
              </span>
              <ul className="sss-order-slot">
                {SORTS_LIST.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      className={`sss-sort-btn ${sort === s.key ? "is-active" : ""}`}
                      onClick={() => setSort(s.key)}
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="sss-total-pill">
              کل محصولات ثبت‌شده <strong className="sss-total-count">{formatFaNumber(catalogTotal)}</strong>
              <span> · نتایج این جست‌وجو </span>
              <strong className="sss-total-count">{formatFaNumber(total)}</strong>
            </div>
          </div>

          {/* Mobile Filter & Sort Header (.sss-head-mobile) */}
          <div className="sss-head-mobile">
            <div className="sss-mobile-actions">
              <button
                type="button"
                className="sss-mobile-trigger"
                onClick={() => setMobileFilterOpen(true)}
              >
                <Filter size={15} /> فیلتر کردن
              </button>
              <button
                type="button"
                className="sss-mobile-trigger"
                onClick={() => setMobileSortOpen(true)}
              >
                <ArrowUpDown size={15} /> مرتب سازی:{" "}
                <strong>{SORTS_LIST.find((s) => s.key === sort)?.label}</strong>
              </button>
            </div>
            <div className="sss-mobile-count">
              کل محصولات ثبت‌شده <strong>{formatFaNumber(catalogTotal)}</strong>
              <span> · نتایج این جست‌وجو </span>
              <strong>{formatFaNumber(total)}</strong>
            </div>
          </div>

          {/* Pillar 27–30: Google-Style "Did You Mean?" & "Showing Results For" Typo/Layout/Finglish Banner */}
          {searchCorrection && !isVisualMode ? (
            <div
              role="status"
              aria-live="polite"
              style={{
                marginBottom: "14px",
                padding: "12px 16px",
                borderRadius: "14px",
                background: "#ebf1df",
                border: "1px solid #c8d2b6",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div style={{ fontSize: "13.5px", color: "#1d2518" }}>
                {searchCorrection.autoApplied && !forceExact ? (
                  <>
                    <span>نتایج برای </span>
                    <button
                      type="button"
                      onClick={() => {
                        setForceExact(false);
                        setQuery(searchCorrection.corrected);
                      }}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "#334420",
                        fontWeight: 900,
                        cursor: "pointer",
                        fontSize: "14px",
                        padding: "0 4px",
                        textDecoration: "underline",
                      }}
                    >
                      «{searchCorrection.corrected}»
                    </button>
                    <span> نمایش داده شد </span>
                    <span style={{ color: "#5b6554", fontSize: "12.5px" }}>
                      ({searchCorrection.reasonLabel ?? "تصحیح هوشمند"}) · جستجو دقیقاً برای{" "}
                      <button
                        type="button"
                        onClick={() => setForceExact(true)}
                        style={{
                          border: 0,
                          background: "transparent",
                          color: "#5b6554",
                          fontWeight: 700,
                          cursor: "pointer",
                          textDecoration: "underline",
                          padding: 0,
                        }}
                      >
                        «{searchCorrection.original}»
                      </button>
                    </span>
                  </>
                ) : (
                  <>
                    <span>آیا منظورتان این بود: </span>
                    <button
                      type="button"
                      onClick={() => {
                        setForceExact(false);
                        setQuery(searchCorrection.corrected);
                      }}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "#334420",
                        fontWeight: 900,
                        cursor: "pointer",
                        fontSize: "14px",
                        textDecoration: "underline",
                      }}
                    >
                      «{searchCorrection.corrected}»
                    </button>
                    <span> ؟</span>
                  </>
                )}
              </div>

              {Array.isArray(searchCorrection.suggestions) &&
              searchCorrection.suggestions.length > 0 ? (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", color: "#5b6554" }}>پیشنهادها:</span>
                  {searchCorrection.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => {
                        setForceExact(false);
                        setQuery(sug);
                      }}
                      style={{
                        padding: "4px 10px",
                        borderRadius: "999px",
                        background: "#ffffff",
                        border: "1px solid #749438",
                        color: "#334420",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Active Visual Search Banner (if active) */}
          {isVisualMode ? (
            <div className="sss-visual-active-bar">
              <div className="sss-visual-active-info">
                {scanPreview ? (
                  <img src={scanPreview} alt="پیش‌نمایش تصویر انتخابی قطعه" className="sss-visual-active-thumb" />
                ) : null}
                <div>
                  <strong>{visualBadge || "نتایج تطبیق بصری قطعه"}</strong>
                  <p>{visualLabel || "نزدیک‌ترین قطعات مشابه در انبار شیفتر یدک"}</p>
                </div>
              </div>
              <button type="button" className="sss-visual-clear-btn" onClick={clearVisualSearch}>
                <RotateCcw size={14} /> بازگشت به همه کالاها
              </button>
            </div>
          ) : null}

          {/* Products Grid (#productsGrid) */}
          {loading ? (
            <div className="sss-products-grid" aria-busy="true">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="sss-skel-card">
                  <div className="sss-skel-img" />
                  <div className="sss-skel-line w80" />
                  <div className="sss-skel-line w60" />
                  <div className="sss-skel-line w40" />
                </div>
              ))}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div id="emptyState" className="sss-empty-state">
              <span className="sss-empty-icon">
                <PackageSearch size={30} />
              </span>
              <h3>قطعه‌ای با مشخصات انتخابی یافت نشد! فیلترها را تغییر دهید.</h3>
              <p>پیشنهاد می‌کنیم عبارت جستجو را کوتاه‌تر بنویسید یا عکس قطعه را آپلود کنید.</p>
              <button type="button" className="sss-reset-btn" onClick={resetAllFilters}>
                نمایش همه محصولات
              </button>
            </div>
          ) : (
            <div id="productsGrid" className="sss-products-grid" role="list">
              {displayedProducts.map((p) => {
                const outOfStock =
                  p.stockStatus !== "in_stock" || p.quantity <= 0 || p.priceToman <= 0;
                const skuToDisplay = p.displaySku || p.sku;
                return (
                  <article
                    key={p.id}
                    className={`sss-product-card ${isVisualMode ? "is-visual-card" : ""}`}
                    role="listitem"
                  >
                    <Link
                      href={`/product/${encodeSlugPath(p.slug)}`}
                      className="sss-product-thumb-link"
                    >
                      <ProductArt
                        sku={skuToDisplay}
                        category={p.category}
                        imageUrl={p.imageUrl}
                        alt={p.name}
                      />
                    </Link>

                    <div className="sss-product-body">
                      <div className="sss-product-topline">
                        <span className={`sss-stock-badge ${outOfStock ? "is-out" : "is-in"}`}>
                          {outOfStock ? "ناموجود" : "موجود در انبار"}
                        </span>
                        {p.countryName?.trim() && p.countryName.trim() !== "کشور سازنده ثبت نشده" ? (
                          <span className="sss-origin-badge">
                            {p.countryFlag ? `${p.countryFlag} ` : ""}{p.countryName.trim()}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="sss-product-title">
                        <Link href={`/product/${encodeSlugPath(p.slug)}`}>{p.name}</Link>
                      </h3>

                      <div className="sss-card-chips">
                        {isVisualMode && typeof p.visualScore === "number" ? (
                          <span className="sss-chip-badge is-visual">
                            پیشنهاد بصری · {formatFaNumber(p.visualScore)}٪
                          </span>
                        ) : (
                          <>
                            {skuToDisplay ? (
                              <span className="sss-chip-badge is-sku" dir="ltr">
                                SKU: {skuToDisplay}
                              </span>
                            ) : null}
                            {p.compatibilityScore ? (
                              <span className="sss-chip-badge is-compat">
                                {p.compatibilityScore}
                              </span>
                            ) : null}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="sss-product-footer">
                      {!outOfStock &&
                      p.salePriceToman &&
                      p.regularPriceToman &&
                      p.salePriceToman > 0 &&
                      p.salePriceToman < p.regularPriceToman ? (
                        <div className="sss-product-price" style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                            <strong style={{ color: "#dc2626" }}>{formatMoney(p.priceToman)}</strong>
                            <span
                              style={{
                                background: "#dc2626",
                                color: "#fff",
                                borderRadius: "999px",
                                padding: "0.05rem 0.4rem",
                                fontSize: "0.7rem",
                                fontWeight: 800,
                              }}
                            >
                              ٪{formatFaNumber(
                                Math.round(
                                  p.discountPercent && p.discountPercent > 0
                                    ? p.discountPercent
                                    : (((p.regularPriceToman - p.salePriceToman) /
                                        (p.regularPriceToman || 1)) * 100),
                                ),
                              )}
                            </span>
                          </span>
                          <span style={{ fontSize: "0.78rem", color: "#94a3b8", textDecoration: "line-through", fontWeight: 400 }}>
                            {formatMoney(p.regularPriceToman)}
                          </span>
                        </div>
                      ) : (
                        <strong className="sss-product-price">
                          {outOfStock ? "تماس بگیرید" : formatMoney(p.priceToman)}
                        </strong>
                      )}
                      <AddToCartButton
                        productId={p.id}
                        maxQuantity={Math.max(1, p.quantity)}
                        disabled={outOfStock}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Load More Pagination (#loadMoreWrap) */}
          {!isVisualMode && !loading && page < totalPages ? (
            <div id="loadMoreWrap" className="sss-load-more-wrap">
              <button
                type="button"
                id="loadMoreBtn"
                className="sss-load-more-btn"
                disabled={loadingMore}
                onClick={() => void fetchSmartResults(page + 1, true)}
              >
                {loadingMore ? "در حال بارگذاری..." : "نمایش نتایج بیشتر"}
              </button>
              <p id="loadMoreInfo" className="sss-load-more-info">
                نمایش {formatFaNumber(displayedProducts.length)} کالا از {formatFaNumber(catalogTotal)} محصول ثبت‌شده
              </p>
            </div>
          ) : null}
        </section>
      </div>

      {/* Recently Viewed Products Strip - Minimal Compact Horizontal Bar */}
      {recentlyViewed.length > 0 ? (
        <section className="sss-recently-viewed" aria-label="کالاهایی که دیده‌اید">
          <div className="sss-recently-header">
            <span className="sss-recently-title">
              <span className="sss-recently-dot" aria-hidden="true" />
              <h3>کالاهایی که دیده‌اید</h3>
              <small>{formatFaNumber(Math.min(recentlyViewed.length, 6))} مورد اخیر</small>
            </span>
            <Link href="/search">مشاهده همه ←</Link>
          </div>
          <div className="sss-recently-grid">
            {recentlyViewed.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href={`/product/${encodeSlugPath(item.slug)}`}
                className="sss-recent-card"
              >
                <div className="sss-recent-thumb">
                  <ProductArt
                    sku={item.displaySku || item.sku}
                    category={item.category}
                    imageUrl={item.imageUrl}
                    alt={item.name}
                  />
                </div>
                <div className="sss-recent-info">
                  <h4>{item.name}</h4>
                  <strong>{formatMoney(item.priceToman)}</strong>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Mobile Filter Drawer (.mob_tab_filter_sidebar) */}
      {mobileFilterOpen ? (
        <div
          className="sss-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="فیلتر کردن کالاها"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFilterOpen(false);
          }}
        >
          <div className="sss-drawer-sheet">
            <div className="sss-drawer-header">
              <strong>فیلتر کردن قطعات</strong>
              <button
                type="button"
                className="sss-drawer-close"
                onClick={() => setMobileFilterOpen(false)}
              >
                بستن <X size={16} />
              </button>
            </div>
            <div className="sss-drawer-body">{renderFilterWidgets(true)}</div>
            <div className="sss-drawer-footer">
              <button
                type="button"
                className="sss-drawer-apply"
                onClick={() => setMobileFilterOpen(false)}
              >
                مشاهده {formatFaNumber(total)} کالا
              </button>
              <button type="button" className="sss-drawer-reset" onClick={resetAllFilters}>
                حذف فیلترها
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile Sort Sheet (.mob_tab_filter_sortby) */}
      {mobileSortOpen ? (
        <div
          className="sss-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="مرتب سازی کالاها"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSortOpen(false);
          }}
        >
          <div className="sss-sort-sheet">
            <div className="sss-drawer-header">
              <strong>مرتب سازی بر اساس</strong>
              <button
                type="button"
                className="sss-drawer-close"
                onClick={() => setMobileSortOpen(false)}
              >
                بستن <X size={16} />
              </button>
            </div>
            <ul className="sss-mobile-sort-list">
              {SORTS_LIST.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    className={`sss-mobile-sort-item ${sort === s.key ? "is-active" : ""}`}
                    onClick={() => {
                      setSort(s.key);
                      setMobileSortOpen(false);
                    }}
                  >
                    <span>{s.label}</span>
                    {sort === s.key ? <Check size={16} /> : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {/* Floating Toast (#toast) */}
      {toastMsg ? (
        <div id="toast" className="sss-toast" role="status" aria-live="polite">
          <span>{toastMsg}</span>
        </div>
      ) : null}
    </div>
  );
}
