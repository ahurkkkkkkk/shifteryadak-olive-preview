// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Flame,
  Headset,
  Heart,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { FadeInSection } from "@/components/motion-provider";
import { motionTokens, springs } from "@/lib/motion-tokens";
import { encodeSlugPath } from "@/lib/seo-helpers";
import AddToCartButton from "@/app/cart/add-to-cart-button";
import { useDemoCart } from "@/app/cart/cart-context";

export type OliveHomeProduct = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  bikeModel: string;
  priceToman: number;
  regularPriceToman?: number;
  salePriceToman?: number | null;
  discountPercent?: number;
  quantity: number;
  stockStatus: string;
  imageUrl?: string;
};

type QuickCircleItem = {
  id: string;
  label: string;
  href?: string;
  image: string;
  kind: "category" | "story" | "more";
};

const HERO_SLIDES = [
  {
    id: "slide-1",
    titleTop: "قطعات با کیفیت",
    titleAccent: "برای عملکرد بهتر",
    subtitle: "با اطمینان خرید کنید",
    ctaLabel: "مشاهده محصولات",
    ctaHref: "/shop",
    image: "/theme-olive/hero-slide-1.webp",
    alt: "موتورسیکلت اسپرت در جاده جنگلی شیفتر یدک",
  },
  {
    id: "slide-2",
    titleTop: "تناسب دقیق قطعه",
    titleAccent: "با مدل موتور شما",
    subtitle: "جستجوی هوشمند با تصویر و کد فنی",
    ctaLabel: "ورود به قطعه‌یاب",
    ctaHref: "/search",
    image: "/theme-olive/hero-slide-2.webp",
    alt: "کالیپر ترمز و سیستم تعلیق موتورسیکلت شیفتر یدک",
  },
];

const QUICK_CIRCLES: QuickCircleItem[] = [
  {
    id: "helmet",
    label: "کلاه ایمنی",
    href: "/product-category/motorcycle-helmets",
    image: "/products/55932.png",
    kind: "category",
  },
  {
    id: "battery",
    label: "باتری",
    href: "/product-category/motorcycle-electrical-system",
    image: "/theme-olive/cats/battery.webp",
    kind: "category",
  },
  {
    id: "oil",
    label: "روغن موتور",
    href: "/product-category/motorcycle-consumables-service",
    image: "/theme-olive/cats/oil.webp",
    kind: "category",
  },
  {
    id: "engine",
    label: "قطعات موتور",
    href: "/product-category/motorcycle-engine-parts",
    image: "/products/44852.png",
    kind: "category",
  },
  {
    id: "brake",
    label: "لنت و ترمز",
    href: "/product-category/motorcycle-brake-safety",
    image: "/theme-olive/cats/brake-pads.webp",
    kind: "category",
  },
  {
    id: "chain",
    label: "زنجیر و دنده",
    href: "/product-category/motorcycle-power-transmission",
    image: "/products/53092.png",
    kind: "category",
  },
  {
    id: "tire",
    label: "لاستیک موتور",
    href: "/product-category/motorcycle-wheels-tires",
    image: "/theme-olive/cats/tire.webp",
    kind: "category",
  },
  {
    id: "stories",
    label: "استوری موتورها",
    image: "/parskala/story-jashnvareh.png",
    kind: "story",
  },
  {
    id: "more",
    label: "بیشتر",
    image: "",
    kind: "more",
  },
];

const CATEGORY_CARDS = [
  {
    id: "c-tire",
    name: "لاستیک موتور",
    href: "/product-category/motorcycle-wheels-tires",
    image: "/theme-olive/cats/tire.webp",
  },
  {
    id: "c-oil",
    name: "روغن موتور",
    href: "/product-category/motorcycle-consumables-service",
    image: "/theme-olive/cats/oil.webp",
  },
  {
    id: "c-battery",
    name: "باتری",
    href: "/product-category/motorcycle-electrical-system",
    image: "/theme-olive/cats/battery.webp",
  },
  {
    id: "c-helmet",
    name: "کلاه ایمنی",
    href: "/product-category/motorcycle-helmets",
    image: "/products/55933.png",
  },
  {
    id: "c-engine",
    name: "قطعات موتوری",
    href: "/product-category/motorcycle-engine-parts",
    image: "/products/44852.png",
  },
  {
    id: "c-ignition",
    name: "سیستم احتراق",
    href: "/product-category/motorcycle-electrical-system",
    image: "/theme-olive/cats/spark-plug.webp",
  },
  {
    id: "c-brake",
    name: "لنت و ترمز",
    href: "/product-category/motorcycle-brake-safety",
    image: "/theme-olive/cats/brake-pads.webp",
  },
  {
    id: "c-accessories",
    name: "لوازم جانبی",
    href: "/product-category/motorcycle-accessories-sport",
    image: "/theme-olive/cats/mirrors.webp",
  },
];

const BIKE_STORIES = [
  {
    title: "جشنواره قطعات",
    avatar: "/parskala/story-jashnvareh.png",
    slide: "/parskala/story-slide-jashnvareh.jpg",
    href: "/shop",
  },
  {
    title: "هوندا کلیک",
    avatar: "/parskala/story-click.png",
    slide: "/parskala/story-slide-click.jpg",
    href: "/product-category/click-parts",
  },
  {
    title: "تی‌وی‌اس آپاچی",
    avatar: "/parskala/story-apache.png",
    slide: "/parskala/story-slide-apache.jpg",
    href: "/product-category/apache-parts",
  },
  {
    title: "بنلی",
    avatar: "/parskala/story-benelli.png",
    slide: "/parskala/story-slide-benelli.jpg",
    href: "/search?q=%D8%A8%D9%86%D9%84%DB%8C",
  },
  {
    title: "کی تی ام",
    avatar: "/parskala/story-ktm.png",
    slide: "/parskala/story-slide-ktm.jpg",
    href: "/search?q=KTM",
  },
  {
    title: "پالس",
    avatar: "/parskala/story-pulse.png",
    slide: "/parskala/story-slide-pulse.jpg",
    href: "/search?q=%D9%BE%D8%A7%D9%84%D8%B3",
  },
  {
    title: "هوندا ۱۲۵",
    avatar: "/parskala/story-honda125.png",
    slide: "/parskala/story-slide-honda125.jpg",
    href: "/product-category/honda-125-parts",
  },
];

const BIKE_FITMENT_OPTIONS: Array<{
  brandValue: string;
  brandLabel: string;
  models: Array<{ value: string; label: string }>;
}> = [
  {
    brandValue: "honda",
    brandLabel: "هوندا / Honda",
    models: [
      { value: "click150", label: "هوندا کلیک 150 / 160" },
      { value: "adv150", label: "هوندا ADV 150 / 160" },
      { value: "pcx150", label: "هوندا PCX 150 / 160" },
      { value: "wave125", label: "هوندا ویو 125" },
      { value: "crf250", label: "هوندا CRF 250L" },
    ],
  },
  {
    brandValue: "yamaha",
    brandLabel: "یاماها / Yamaha",
    models: [
      { value: "aerox155", label: "یاماها آیروکس 155" },
      { value: "nmax155", label: "یاماها ان مکس 155" },
      { value: "lexi155", label: "یاماها لکسی 155" },
    ],
  },
  {
    brandValue: "tvs",
    brandLabel: "تی‌وی‌اس / TVS",
    models: [{ value: "apache180", label: "آپاچی RTR 180 / 200" }],
  },
  {
    brandValue: "benelli",
    brandLabel: "بنلی / Benelli",
    models: [
      { value: "tnt150", label: "بنلی TNT 150" },
      { value: "tnt250", label: "بنلی TNT 250" },
      { value: "leoncino", label: "بنلی لئونچینو / کا-لایت" },
    ],
  },
  {
    brandValue: "bajaj",
    brandLabel: "باجاج / Bajaj",
    models: [
      { value: "ns200", label: "پالس NS 200" },
      { value: "pulsar180", label: "پالس 180 / UG4" },
    ],
  },
  {
    brandValue: "kawasaki",
    brandLabel: "کاوازاکی / Kawasaki",
    models: [{ value: "all", label: "همه مدل‌های کاوازاکی" }],
  },
  {
    brandValue: "ktm",
    brandLabel: "کی‌تی‌ام / KTM",
    models: [{ value: "all", label: "دوک و آرسی (KTM)" }],
  },
];

const FEATURED_BRANDS = [
  {
    name: "Honda",
    labelFa: "هوندا",
    logo: "/theme-olive/brands/honda.webp",
    href: "/search?mfr=honda",
  },
  {
    name: "Yamaha",
    labelFa: "یاماها",
    logo: "/theme-olive/brands/yamaha.webp",
    href: "/search?mfr=yamaha",
  },
  {
    name: "Suzuki",
    labelFa: "سوزوکی",
    logo: "/theme-olive/brands/suzuki.webp",
    href: "/search?q=suzuki",
  },
  {
    name: "Benelli",
    labelFa: "بنلی",
    logo: "/theme-olive/brands/benelli.webp",
    href: "/search?mfr=benelli",
  },
  {
    name: "Bajaj",
    labelFa: "باجاج",
    logo: "/theme-olive/brands/bajaj.webp",
    href: "/search?mfr=bajaj",
  },
  {
    name: "TVS",
    labelFa: "تی‌وی‌اس",
    logo: "/theme-olive/brands/tvs.webp",
    href: "/search?mfr=tvs",
  },
  {
    name: "Kawasaki",
    labelFa: "کاوازاکی",
    logo: "/theme-olive/brands/kawasaki.webp",
    href: "/search?q=kawasaki",
  },
  {
    name: "KTM",
    labelFa: "کی‌تی‌ام",
    logo: "/theme-olive/brands/ktm.webp",
    href: "/search?q=ktm",
  },
];

const PARTNER_COMPANIES = [
  {
    name: "Golden KH",
    logo: "/theme-olive/partners/golden-kh.webp",
    href: "/search?q=KH",
  },
  {
    name: "Rapido",
    logo: "/theme-olive/partners/rapido.webp",
    href: "/search?q=rapido",
  },
  {
    name: "Tekno",
    logo: "/theme-olive/partners/tekno.webp",
    href: "/search?q=tekno",
  },
  {
    name: "Lion",
    logo: "/theme-olive/partners/lion.webp",
    href: "/search?q=lion",
  },
  {
    name: "Cookma",
    logo: "/theme-olive/partners/cookma.webp",
    href: "/search?q=cookma",
  },
];

const formatFa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

function resolveProductImage(url?: string): string {
  const raw = (url ?? "").trim();
  if (!raw || raw === "/shiftery-logo.png") return "/shiftery-logo.png";
  if (raw.startsWith("/wp-content/uploads/")) return `https://shifteryadak.ir${raw}`;
  return raw;
}

export default function OliveHomeStorefront({
  products,
}: {
  products: OliveHomeProduct[];
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const { wishlist, toggleWishlist, hydrated } = useDemoCart();

  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [fitmentOpen, setFitmentOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState("honda");
  const [selectedModel, setSelectedModel] = useState("click150");
  const [storyIdx, setStoryIdx] = useState<number | null>(null);
  const [storyProgress, setStoryProgress] = useState(0);

  const catCarouselRef = useRef<HTMLDivElement | null>(null);
  const brandCarouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (heroPaused || prefersReduced) return;
    const timer = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [heroPaused, prefersReduced]);

  useEffect(() => {
    if (storyIdx === null) return;
    setStoryProgress(0);
    const stepTimer = window.setInterval(() => {
      setStoryProgress((prev) => {
        if (prev >= 100) {
          if (storyIdx < BIKE_STORIES.length - 1) {
            setStoryIdx(storyIdx + 1);
            return 0;
          }
          setStoryIdx(null);
          return 100;
        }
        return prev + 4;
      });
    }, 200);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStoryIdx(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(stepTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [storyIdx]);

  const activeBrandObj =
    BIKE_FITMENT_OPTIONS.find((b) => b.brandValue === selectedBrand) ?? BIKE_FITMENT_OPTIONS[0];

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const handleFitmentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedModel && selectedModel !== "all") {
      router.push(
        `/search?mfr=${encodeURIComponent(selectedBrand)}&model=${encodeURIComponent(selectedModel)}`,
      );
    } else {
      router.push(`/search?mfr=${encodeURIComponent(selectedBrand)}`);
    }
  };

  const scrollTrack = (el: HTMLDivElement | null, dir: -1 | 1) => {
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  const activeSlide = HERO_SLIDES[heroIdx];

  return (
    <div className="olive-home-shell" dir="rtl">
      {/* 1. HERO CAROUSEL BANNER */}
      <section
        className="olive-hero-section"
        aria-label="ویترین اصلی شیفتر یدک"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        <AnimatePresence mode="wait">
          <m.div
            key={activeSlide.id}
            className="olive-hero-slide"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0.92 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 1 } : { opacity: 0.92 }}
            transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeSlide.image}
              alt={activeSlide.alt}
              className="olive-hero-bg-img"
              width={1440}
              height={620}
              fetchPriority={heroIdx === 0 ? "high" : "auto"}
            />
            <div className="olive-hero-scrim" aria-hidden="true" />

            <div className="olive-hero-copy">
              <h2 className="olive-hero-headline">
                {activeSlide.titleTop}
                <strong>{activeSlide.titleAccent}</strong>
              </h2>
              <p className="olive-hero-subtitle">{activeSlide.subtitle}</p>
              <Link href={activeSlide.ctaHref} className="olive-hero-cta">
                <span>{activeSlide.ctaLabel}</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </m.div>
        </AnimatePresence>

        <button
          type="button"
          className="olive-hero-arrow is-prev"
          aria-label="اسلاید قبلی"
          onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        >
          <ChevronRight size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="olive-hero-arrow is-next"
          aria-label="اسلاید بعدی"
          onClick={() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)}
        >
          <ChevronLeft size={19} aria-hidden="true" />
        </button>

        <div className="olive-hero-dots" role="tablist" aria-label="انتخاب اسلاید">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === heroIdx}
              aria-label={`اسلاید ${formatFa(idx + 1)}`}
              className={`olive-hero-dot ${idx === heroIdx ? "is-active" : ""}`}
              onClick={() => setHeroIdx(idx)}
            />
          ))}
        </div>

        {/* Subtle organic curved bottom cutout matching mockup */}
        <svg
          className="olive-hero-wave"
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,40 L0,18 Q360,0 720,20 T1440,14 L1440,40 Z"
            fill="currentColor"
          />
        </svg>
      </section>

      {/* 2. CIRCULAR QUICK CATEGORIES + STORIES CIRCLE */}
      <section className="olive-circles-section" aria-label="دسترسی سریع دسته‌ها و استوری‌ها">
        <div className="olive-circles-track">
          {QUICK_CIRCLES.map((item) => {
            if (item.kind === "more") {
              return (
                <button
                  key={item.id}
                  type="button"
                  className="olive-circle-item is-more"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent("shifter:open-categories-drawer"))
                  }
                >
                  <span className="olive-circle-ring">
                    <span className="olive-circle-inner">
                      <MoreHorizontal size={28} color="#1D2518" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="olive-circle-label">{item.label}</span>
                </button>
              );
            }

            if (item.kind === "story") {
              return (
                <button
                  key={item.id}
                  type="button"
                  className="olive-circle-item is-story"
                  onClick={() => setStoryIdx(0)}
                >
                  <span className="olive-circle-ring">
                    <span className="olive-circle-inner">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image} alt={item.label} width={84} height={84} />
                    </span>
                  </span>
                  <span className="olive-circle-label">{item.label}</span>
                </button>
              );
            }

            return (
              <Link key={item.id} href={item.href || "/shop"} className="olive-circle-item">
                <span className="olive-circle-ring">
                  <span className="olive-circle-inner">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.label} width={84} height={84} />
                  </span>
                </span>
                <span className="olive-circle-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. DUAL SEARCH BAR + EXPANDABLE FITMENT SELECTOR */}
      <section className="olive-search-deck" aria-label="جستجوی پیشرفته و تصویری قطعات">
        <div className="olive-dual-search-bar">
          <button
            type="button"
            className={`olive-pill-action-btn ${fitmentOpen ? "is-open" : ""}`}
            aria-expanded={fitmentOpen}
            aria-label="جستجوی پیشرفته بر اساس مدل موتور"
            onClick={() => setFitmentOpen((v) => !v)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>جستجوی پیشرفته</span>
          </button>

          <form
            className="olive-center-search-form"
            role="search"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="نام قطعه یا برند را جستجو کنید..."
              aria-label="نام قطعه یا برند را جستجو کنید"
            />
            <button type="submit" className="olive-center-search-submit" aria-label="جستجو">
              <Search size={17} aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            className="olive-pill-action-btn"
            aria-label="جستجوی تصویری قطعه"
            onClick={() => window.dispatchEvent(new CustomEvent("shifter:open-visual-search"))}
          >
            <Camera size={16} aria-hidden="true" />
            <span>جستجوی تصویری</span>
          </button>
        </div>

        <AnimatePresence>
          {fitmentOpen ? (
            <m.div
              key="olive-fitment-tray"
              className="olive-fitment-tray"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={springs.snappy}
            >
              <div className="olive-fitment-tray-head">
                <strong>
                  <Sparkles size={16} color="#465a28" aria-hidden="true" />
                  انتخاب سریع قطعه بر اساس برند و مدل موتورسیکلت
                </strong>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <Link href="/fitment" style={{ fontSize: "12px", fontWeight: 800 }}>
                    جدول تناسب فنی ↙
                  </Link>
                  <button
                    type="button"
                    aria-label="بستن انتخابگر مدل موتور"
                    onClick={() => setFitmentOpen(false)}
                    style={{
                      border: "1px solid var(--border)",
                      background: "var(--page-bg)",
                      borderRadius: "8px",
                      width: "30px",
                      height: "30px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <form className="olive-fitment-tray-form" onSubmit={handleFitmentSubmit}>
                <select
                  aria-label="انتخاب برند موتورسیکلت"
                  className="olive-fitment-select"
                  value={selectedBrand}
                  onChange={(e) => {
                    const nextBrand = e.target.value;
                    setSelectedBrand(nextBrand);
                    const found = BIKE_FITMENT_OPTIONS.find((b) => b.brandValue === nextBrand);
                    setSelectedModel(found?.models[0]?.value ?? "all");
                  }}
                >
                  {BIKE_FITMENT_OPTIONS.map((b) => (
                    <option key={b.brandValue} value={b.brandValue}>
                      {b.brandLabel}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="انتخاب مدل موتورسیکلت"
                  className="olive-fitment-select"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                >
                  {activeBrandObj.models.map((mItem) => (
                    <option key={mItem.value} value={mItem.value}>
                      {mItem.label}
                    </option>
                  ))}
                </select>

                <button type="submit" className="shopping-primary-button">
                  مشاهده قطعات سازگار
                </button>
              </form>
            </m.div>
          ) : null}
        </AnimatePresence>
      </section>

      {/* 4. 4-FEATURE TRUST STRIP */}
      <FadeInSection>
        <section className="olive-trust-strip" aria-label="مزایای خرید از شیفتر یدک">
          <div className="olive-trust-item">
            <span className="olive-trust-icon" aria-hidden="true">
              <Headset size={20} />
            </span>
            <div className="olive-trust-copy">
              <strong>پشتیبانی تلفنی و آنلاین</strong>
              <span>۹ تا ۱۸ تلفنی و ۲۴ ساعته آنلاین</span>
            </div>
          </div>

          <div className="olive-trust-item">
            <span className="olive-trust-icon" aria-hidden="true">
              <Truck size={20} />
            </span>
            <div className="olive-trust-copy">
              <strong>ارسال سریع به سراسر کشور</strong>
              <span>پیک اختصاصی تهران و پست پیشتاز</span>
            </div>
          </div>

          <div className="olive-trust-item">
            <span className="olive-trust-icon" aria-hidden="true">
              <RefreshCw size={20} />
            </span>
            <div className="olive-trust-copy">
              <strong>ضمانت بازگشت تا ۱۰ روز</strong>
              <span>تضمین تطابق فنی و سلامت کالا</span>
            </div>
          </div>

          <div className="olive-trust-item">
            <span className="olive-trust-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <div className="olive-trust-copy">
              <strong>اصالت کالا با ضمانت کیفیت</strong>
              <span>تامین مستقیم قطعات OEM و معتبر</span>
            </div>
          </div>
        </section>
      </FadeInSection>

      {/* 5. PRODUCT CATEGORIES CAROUSEL */}
      <FadeInSection>
        <section aria-labelledby="olive-cats-heading">
          <div className="olive-section-head">
            <h2 id="olive-cats-heading" className="olive-section-title">
              دسته بندی محصولات
            </h2>
            <Link href="/product-category/motorcycle-spare-parts" className="olive-section-link">
              <span>مشاهده همه</span>
              <ArrowLeft size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="olive-carousel-wrap">
            <button
              type="button"
              className="olive-carousel-arrow is-prev"
              aria-label="دسته‌های قبلی"
              onClick={() => scrollTrack(catCarouselRef.current, 1)}
            >
              <ChevronRight size={17} />
            </button>
            <div ref={catCarouselRef} className="olive-carousel-track">
              {CATEGORY_CARDS.map((cat) => (
                <Link key={cat.id} href={cat.href} className="olive-cat-card">
                  <div className="olive-cat-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={cat.name}
                      width={96}
                      height={82}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="olive-carousel-arrow is-next"
              aria-label="دسته‌های بعدی"
              onClick={() => scrollTrack(catCarouselRef.current, -1)}
            >
              <ChevronLeft size={17} />
            </button>
          </div>
        </section>
      </FadeInSection>

      {/* 6. BEST SELLERS GRID (پرفروش ها) */}
      <FadeInSection>
        <section aria-labelledby="olive-bestsellers-heading">
          <div className="olive-section-head">
            <h2 id="olive-bestsellers-heading" className="olive-section-title">
              <Flame size={20} color="#dc2626" fill="#f97316" aria-hidden="true" />
              <span>پرفروش ها</span>
            </h2>
            <Link href="/shop" className="olive-section-link">
              <span>فروشگاه کامل</span>
              <ArrowLeft size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="olive-bestsellers-grid" role="list">
            {products.map((p) => {
              const wished = hydrated && wishlist.includes(p.id);
              const outOfStock = p.stockStatus !== "in_stock" || p.quantity <= 0 || p.priceToman <= 0;
              const regular = Number(p.regularPriceToman) || 0;
              const current = Number(p.priceToman) || 0;
              const hasDiscount = !outOfStock && regular > current && current > 0;
              const discountPct = hasDiscount
                ? Math.round(
                    p.discountPercent && p.discountPercent > 0
                      ? p.discountPercent
                      : ((regular - current) / regular) * 100,
                  )
                : 0;
              const prodHref = `/product/${encodeSlugPath(p.slug)}`;

              return (
                <article key={p.id} className="olive-product-card" role="listitem">
                  <button
                    type="button"
                    className={`olive-card-wish-btn ${wished ? "is-active" : ""}`}
                    aria-label={wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
                    aria-pressed={wished}
                    onClick={() => toggleWishlist(p.id)}
                  >
                    <Heart size={15} fill={wished ? "#dc2626" : "none"} aria-hidden="true" />
                  </button>

                  {hasDiscount && discountPct > 0 ? (
                    <span className="olive-discount-ribbon">
                      {formatFa(discountPct)}٪ تخفیف
                    </span>
                  ) : null}

                  <Link href={prodHref} className="olive-product-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveProductImage(p.imageUrl)}
                      alt={p.name}
                      width={240}
                      height={180}
                      loading="lazy"
                      decoding="async"
                    />
                  </Link>

                  <h3 className="olive-product-title">
                    <Link href={prodHref}>{p.name}</Link>
                  </h3>

                  <div className="olive-product-price-row">
                    <span className="olive-price-now">
                      {outOfStock ? "تماس بگیرید" : formatFa(current)}
                      {!outOfStock ? <small>تومان</small> : null}
                    </span>
                    {hasDiscount ? (
                      <span className="olive-price-was">{formatFa(regular)}</span>
                    ) : null}
                  </div>

                  <AddToCartButton
                    productId={p.id}
                    maxQuantity={Math.max(1, p.quantity)}
                    disabled={outOfStock}
                    showStepper
                  />
                </article>
              );
            })}
          </div>
        </section>
      </FadeInSection>

      {/* 7. MID-PAGE DARK OLIVE PROMO BANNER */}
      <FadeInSection>
        <section className="olive-promo-banner" aria-label="تضمین کیفیت برندهای شیفتر یدک">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/theme-olive/promo-brake-banner.webp"
            alt="دیسک ترمز و کالیپر حرفه‌ای موتورسیکلت"
            className="olive-promo-banner-img"
            width={1320}
            height={220}
            loading="lazy"
          />
          <div className="olive-promo-banner-scrim" aria-hidden="true" />
          <div className="olive-promo-copy">
            <h2>کیفیت، امنیت، اعتماد</h2>
            <p>انتخاب حرفه‌ای موتورسواران</p>
          </div>
          <Link href="#olive-brands-section" className="olive-hero-cta">
            <span>مشاهده برندها</span>
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
        </section>
      </FadeInSection>

      {/* 8. BRANDS STRIP */}
      <FadeInSection>
        <section id="olive-brands-section" aria-labelledby="olive-brands-heading">
          <div className="olive-section-head">
            <h2 id="olive-brands-heading" className="olive-section-title">
              برندها
            </h2>
          </div>

          <div className="olive-carousel-wrap">
            <button
              type="button"
              className="olive-carousel-arrow is-prev"
              aria-label="برندهای قبلی"
              onClick={() => scrollTrack(brandCarouselRef.current, 1)}
            >
              <ChevronRight size={17} />
            </button>
            <div ref={brandCarouselRef} className="olive-brands-pill-bar">
              {FEATURED_BRANDS.map((brand) => (
                <Link
                  key={brand.name}
                  href={brand.href}
                  className="olive-brand-chip"
                  title={`قطعات ${brand.labelFa} (${brand.name})`}
                  aria-label={`قطعات موتورسیکلت ${brand.labelFa} (${brand.name})`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={brand.logo}
                    alt={`لوگوی ${brand.name}`}
                    className="olive-brand-logo-img"
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="olive-carousel-arrow is-next"
              aria-label="برندهای بعدی"
              onClick={() => scrollTrack(brandCarouselRef.current, -1)}
            >
              <ChevronLeft size={17} />
            </button>
          </div>
        </section>
      </FadeInSection>

      {/* 9. PARTNER COMPANIES STRIP */}
      <FadeInSection>
        <section aria-labelledby="olive-partners-heading">
          <div className="olive-section-head">
            <h2 id="olive-partners-heading" className="olive-section-title">
              شرکت‌هایی که با آن‌ها طرف قرارداد هستیم
            </h2>
          </div>
          <div className="olive-partners-bar">
            {PARTNER_COMPANIES.map((partner) => (
              <Link
                key={partner.name}
                href={partner.href}
                className="olive-partner-mark"
                title={`محصولات شرکت ${partner.name}`}
                aria-label={`محصولات شرکت ${partner.name}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partner.logo}
                  alt={`لوگوی شرکت ${partner.name}`}
                  className="olive-partner-logo-img"
                  loading="lazy"
                  decoding="async"
                />
              </Link>
            ))}
          </div>
        </section>
      </FadeInSection>

      {/* OLIVE BIKE STORIES MODAL */}
      <AnimatePresence>
        {storyIdx !== null ? (
          <m.div
            key="olive-story-modal"
            className="olive-story-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="استوری قطعات موتورسیکلت"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setStoryIdx(null);
            }}
          >
            <m.div
              className="olive-story-viewer"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={springs.gentle}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BIKE_STORIES[storyIdx].slide}
                alt={BIKE_STORIES[storyIdx].title}
                className="olive-story-bg"
              />
              <div className="olive-story-top">
                <div
                  className="olive-story-bars"
                  style={{
                    gridTemplateColumns: `repeat(${BIKE_STORIES.length}, minmax(0, 1fr))`,
                  }}
                >
                  {BIKE_STORIES.map((st, idx) => (
                    <div key={st.title} className="olive-story-bar-track">
                      <div
                        className="olive-story-bar-fill"
                        style={{
                          width:
                            idx < storyIdx
                              ? "100%"
                              : idx === storyIdx
                                ? `${storyProgress}%`
                                : "0%",
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="olive-story-head-row">
                  <div className="olive-story-user">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={BIKE_STORIES[storyIdx].avatar}
                      alt={BIKE_STORIES[storyIdx].title}
                    />
                    <strong>{BIKE_STORIES[storyIdx].title}</strong>
                  </div>
                  <button
                    type="button"
                    aria-label="بستن استوری"
                    onClick={() => setStoryIdx(null)}
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "50%",
                      border: "1px solid rgba(255,255,255,0.35)",
                      background: "rgba(23,30,19,0.5)",
                      color: "#fff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="olive-story-nav is-prev"
                aria-label="استوری قبلی"
                onClick={() => {
                  setStoryProgress(0);
                  setStoryIdx((storyIdx - 1 + BIKE_STORIES.length) % BIKE_STORIES.length);
                }}
              >
                <ChevronRight size={18} />
              </button>
              <button
                type="button"
                className="olive-story-nav is-next"
                aria-label="استوری بعدی"
                onClick={() => {
                  setStoryProgress(0);
                  setStoryIdx((storyIdx + 1) % BIKE_STORIES.length);
                }}
              >
                <ChevronLeft size={18} />
              </button>

              <div className="olive-story-bottom">
                <Link
                  href={BIKE_STORIES[storyIdx].href}
                  className="olive-story-cta"
                  onClick={() => setStoryIdx(null)}
                >
                  <span>مشاهده قطعات مرتبط</span>
                  <ArrowLeft size={15} aria-hidden="true" />
                </Link>
              </div>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
