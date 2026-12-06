// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  Camera,
  Check,
  ChevronLeft,
  Grid,
  Headset,
  Heart,
  HelpCircle,
  Home,
  Layers,
  Menu,
  PackageSearch,
  Phone,
  RefreshCw,
  Search,
  ShoppingCart,
  Store,
  User,
  Wrench,
  X,
} from "lucide-react";
import { liveCategories } from "@shiftery/contracts";
import CartLink from "../cart/cart-link";
import { useDemoCart } from "../cart/cart-context";
import { encodeSlugPath } from "@/lib/seo-helpers";
import { infoPageHref } from "@/lib/info-pages";

export type ShoppingStep = "cart" | "review" | "saved";

const steps: Array<{ id: ShoppingStep; title: string; href: string }> = [
  { id: "cart", title: "سبد خرید", href: "/cart" },
  { id: "review", title: "نشانی و پرداخت", href: "/checkout" },
  { id: "saved", title: "تکمیل سفارش", href: "/account" },
];

type StoreCategory = {
  id: number;
  parentId: number | null;
  slug: string;
  rawSlug: string;
  name: string;
  count: number;
  ancestorSlugs: string[];
};

function normalizeStoreCategory(value: unknown): StoreCategory | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const id = Number(raw.id);
  const slug = String(raw.slug ?? raw.rawSlug ?? "").trim();
  const name = String(raw.name ?? "").trim();
  if (!Number.isSafeInteger(id) || id <= 0 || !slug || !name) return null;
  const rawCount = Number(raw.count ?? raw.productCount ?? 0);
  const parentValue = raw.parentId ?? raw.parent_id ?? raw.parent;
  const parsedParentId =
    parentValue == null || String(parentValue).trim() === ""
      ? null
      : Number(
          typeof parentValue === "object" && parentValue !== null
            ? (parentValue as Record<string, unknown>).id
            : parentValue,
        );
  const parentId =
    parsedParentId !== null && Number.isSafeInteger(parsedParentId) && parsedParentId > 0
      ? parsedParentId
      : null;
  return {
    id,
    parentId: Number.isSafeInteger(parentId) ? parentId : null,
    slug,
    rawSlug: String(raw.rawSlug ?? slug).trim(),
    name,
    count: Number.isFinite(rawCount) ? Math.max(0, rawCount) : 0,
    ancestorSlugs: Array.isArray(raw.ancestorSlugs)
      ? raw.ancestorSlugs.map((item) => String(item))
      : [],
  };
}

const QUICK_MOBILE_CATEGORIES: Array<{ label: string; href: string }> = [
  { label: "قطعات موتوری", href: "/product-category/motorcycle-engine-parts" },
  { label: "لنت و ترمز", href: "/product-category/motorcycle-brake-safety" },
  { label: "کلاه ایمنی", href: "/product-category/motorcycle-helmets" },
  { label: "باتری و برق", href: "/product-category/motorcycle-electrical-system" },
  { label: "روغن و مصرفی", href: "/product-category/motorcycle-consumables-service" },
  { label: "لاستیک موتور", href: "/product-category/motorcycle-wheels-tires" },
];

export default function ShoppingFlowHeader({ step }: { step?: ShoppingStep }) {
  const pathname = usePathname() || "";
  const activeIndex = step ? steps.findIndex((item) => item.id === step) : -1;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [catSearch, setCatSearch] = useState("");
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoriesLoadError, setCategoriesLoadError] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null);
  const { lines, hydrated } = useDemoCart();
  const cartCount = lines.reduce((total, line) => total + line.quantity, 0);
  const formattedCartCount = hydrated
    ? new Intl.NumberFormat("fa-IR").format(cartCount)
    : "۰";

  useEffect(() => {
    const openHandler = () => {
      setMobileNavOpen(false);
      setDrawerOpen(true);
    };
    window.addEventListener("shifter:open-categories-drawer", openHandler);
    return () => window.removeEventListener("shifter:open-categories-drawer", openHandler);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen && !drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen, drawerOpen]);

  const megaGroups = useMemo(() => {
    const preferredGroups = [
      { id: 3146, label: "قطعات بر اساس مدل موتور" },
      { id: 3120, label: "بدنه، فلاپ و تزئینات" },
      { id: 3088, label: "برق، چراغ و سیستم جرقه‌زنی" },
      { id: 3073, label: "قطعات انجین و موتوری" },
      { id: 3105, label: "ترمز، دیسک و ایمنی" },
      { id: 3113, label: "تعلیق، کمک‌فنر و جلو‌بندی" },
      { id: 3098, label: "انتقال قدرت، زنجیر و کلاچ" },
      { id: 3178, label: "کلاه ایمنی موتورسیکلت" },
      { id: 3081, label: "سوخت‌رسانی، انژکتور و هوا" },
      { id: 3137, label: "لوازم مصرفی و سرویس" },
      { id: 3130, label: "چرخ، رینگ و لاستیک" },
      { id: 3191, label: "اکسسوری و تجهیزات موتورسواری" },
      { id: 15, label: "همه دسته‌های لوازم یدکی" },
    ];
    return preferredGroups
      .map((item) => {
        const found = categories.find((category) => category.id === item.id);
        return found ? { ...found, displayLabel: item.label } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [categories]);

  const activeParentCategory = useMemo(
    () => megaGroups.find((g) => g.id === selectedParentId) ?? null,
    [megaGroups, selectedParentId],
  );

  const filteredCategories = useMemo(() => {
    const normalizeSearch = (value: string) =>
      value
        .normalize("NFKC")
        .replace(/[\u200B-\u200F\uFEFF]/g, "")
        .trim()
        .toLocaleLowerCase("fa-IR");
    const q = normalizeSearch(catSearch);
    const categoriesWithProducts = categories.filter((category) => Number(category.count) > 0);
    const browseCategories = categoriesWithProducts.length > 0 ? categoriesWithProducts : categories;
    if (q) {
      return [...categories]
        .filter(
          (c) =>
            normalizeSearch(c.name).includes(q) ||
            normalizeSearch(c.slug).includes(q) ||
            normalizeSearch(c.rawSlug).includes(q),
        )
        .sort((a, b) => b.count - a.count)
        .slice(0, 48);
    }
    if (selectedParentId !== null) {
      const parentObj = categories.find((c) => c.id === selectedParentId);
      const parentSlug = parentObj?.slug || "";
      const children = [...categories]
        .filter(
          (c) =>
            c.id !== selectedParentId &&
            (c.parentId === selectedParentId ||
              (parentSlug && c.ancestorSlugs.includes(parentSlug))),
        )
        .sort((a, b) => b.count - a.count)
        .slice(0, 42);
      const activeChildren = children.filter((category) => Number(category.count) > 0);
      if (activeChildren.length > 0) return activeChildren;
      if (children.length > 0) return children;
      return parentObj ? [parentObj] : browseCategories.slice(0, 36);
    }
    return [...browseCategories].sort((a, b) => b.count - a.count).slice(0, 36);
  }, [catSearch, selectedParentId, categories]);

  useEffect(() => {
    if (!drawerOpen || categoriesLoaded) return;

    let active = true;
    const controller = new AbortController();
    const loadCategories = async () => {
      setCategoriesLoading(true);
      setCategoriesLoadError(false);
      try {
        const response = await fetch("/api/local/catalog/categories", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("category request failed");
        const payload: unknown = await response.json();
        const records = Array.isArray(payload)
          ? payload
          : payload &&
              typeof payload === "object" &&
              Array.isArray((payload as { items?: unknown }).items)
            ? (payload as { items: unknown[] }).items
            : [];
        const normalized = records
          .map(normalizeStoreCategory)
          .filter((item): item is StoreCategory => item !== null);
        if (!normalized.length) throw new Error("category list was empty");
        if (active) setCategories(normalized);
      } catch {
        const fallback = (Array.isArray(liveCategories) ? liveCategories : [])
          .map(normalizeStoreCategory)
          .filter((item): item is StoreCategory => item !== null);
        if (active) {
          setCategories(fallback);
          setCategoriesLoadError(fallback.length === 0);
        }
      } finally {
        if (active) {
          setCategoriesLoading(false);
          setCategoriesLoaded(true);
        }
      }
    };

    void loadCategories();
    return () => {
      active = false;
      controller.abort();
    };
  }, [drawerOpen, categoriesLoaded]);

  const isShopActive =
    pathname === "/shop" || pathname === "/search" || pathname === "/find-parts";
  const isCategoryActive = pathname.startsWith("/product-category");
  const isContactActive = pathname.includes("تماس") || pathname.includes("contact");

  return (
    <div className="shifter-site-chrome">
      <div className="shifter-topbar">
        <div className="shifter-wrap">
          <p>
            <span className="shifter-status-dot" /> موتور شما، تخصص ماست ·{" "}
            <strong>ارسال سریع به سراسر کشور</strong>
          </p>
          <div className="shifter-topbar-links">
            <span className="shifter-eyebrow">
              پاسخ‌گویی تلفنی ۹ صبح الی ۱۸ · پشتیبانی آنلاین در واتس‌اپ و تلگرام
            </span>
          </div>
        </div>
      </div>

      <header className="shifter-header shopping-header">
        <div className="shifter-wrap shifter-header-main shopping-header-main">
          <button
            type="button"
            className="shifter-tool-button shifter-mobile-menu-button"
            aria-label="باز کردن منوی اصلی سایت"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <Link className="shifter-brand shopping-brand" href="/" aria-label="شیفتر یدک، صفحه اصلی">
            <span className="shifter-brand-logo-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/shiftery-logo.png"
                alt="نشان اصلی شیفتر یدک"
                width={38}
                height={38}
              />
            </span>
            <span className="shifter-brand-copy">
              <strong>شیفتر یدک</strong>
              <span>SHIFTER YADAK</span>
            </span>
          </Link>

          <nav className="shifter-desktop-nav" aria-label="ناوبری اصلی">
            <Link href="/" data-active={pathname === "/"}>
              صفحه اصلی
            </Link>
            <Link href="/shop" data-active={isShopActive}>
              فروشگاه
            </Link>
            <button
              type="button"
              className="shifter-desktop-nav-btn"
              data-active={isCategoryActive || drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              دسته بندی <span aria-hidden="true">⌄</span>
            </button>
            <Link href={infoPageHref("contact")} data-active={isContactActive}>
              تماس با ما
            </Link>
          </nav>

          <div className="shifter-header-tools">
            {!(pathname === "/search" || pathname === "/shop" || pathname === "/find-parts") ? (
              <form
                className="shifter-search-form shopping-header-search"
                action="/search"
                method="get"
                role="search"
              >
                <input
                  id="shifter-header-search-input"
                  type="search"
                  name="q"
                  placeholder="جستجو در قطعات و لوازم موتور..."
                  aria-label="جستجو در محصولات"
                  autoComplete="off"
                />
                <button type="submit" aria-label="جستجو">
                  <Search size={16} aria-hidden="true" />
                </button>
              </form>
            ) : null}

            <Link
              className="shifter-tool-button shifter-account-button shopping-orders-link"
              href="/account"
              aria-label="حساب کاربری"
            >
              <User size={19} aria-hidden="true" />
            </Link>

            <CartLink />
          </div>
        </div>

        {step ? (
          <div className="shifter-wrap shifter-stepper-wrap">
            <ol className="shopping-stepper" aria-label="مراحل خرید">
              {steps.map((item, index) => {
                const complete = index < activeIndex;
                const current = index === activeIndex;
                return (
                  <li key={item.id} data-current={current} data-complete={complete}>
                    <span className="shopping-step-number" aria-hidden="true">
                      {complete ? (
                        <Check size={14} />
                      ) : (
                        new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2 }).format(
                          index + 1,
                        )
                      )}
                    </span>
                    {complete ? (
                      <Link href={item.href}>{item.title}</Link>
                    ) : (
                      <span aria-current={current ? "step" : undefined}>{item.title}</span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </header>

      {/* Mobile Bottom Nav: 5 items with Visual Search Camera Icon centered at index 2 */}
      <nav className="shifter-mobile-bottom-nav" aria-label="ناوبری موبایل">
        <Link href="/" className={pathname === "/" ? "active" : ""}>
          <Home size={20} aria-hidden="true" />
          <span>خانه</span>
        </Link>
        <Link href="/shop" className={isShopActive ? "active" : ""}>
          <Store size={20} aria-hidden="true" />
          <span>فروشگاه</span>
        </Link>
        <button
          type="button"
          className="shifter-image-nav"
          aria-label="جستجوی تصویری قطعه با دوربین"
          onClick={() => window.dispatchEvent(new CustomEvent("shifter:open-visual-search"))}
        >
          <Camera size={23} aria-hidden="true" />
        </button>
        <Link href="/cart" className={pathname === "/cart" ? "active" : ""}>
          <ShoppingCart size={20} aria-hidden="true" />
          {cartCount > 0 ? (
            <span className="shifter-mobile-nav-cart-badge">{formattedCartCount}</span>
          ) : null}
          <span>سبد خرید</span>
        </Link>
        <Link href="/account" className={pathname === "/account" ? "active" : ""}>
          <User size={20} aria-hidden="true" />
          <span>حساب کاربری</span>
        </Link>
      </nav>

      {mobileNavOpen ? (
        <div
          className="olive-nav-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="منوی اصلی شیفتر یدک"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="olive-nav-drawer"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="olive-nav-drawer-head">
              <Link
                href="/"
                className="olive-nav-drawer-brand"
                onClick={() => setMobileNavOpen(false)}
              >
                <span className="shifter-brand-logo-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/shiftery-logo.png" alt="شیفتر یدک" width={30} height={30} />
                </span>
                <div>
                  <strong>شیفتر یدک</strong>
                  <span>فروشگاه قطعات اصلی موتورسیکلت</span>
                </div>
              </Link>
              <button
                type="button"
                className="olive-nav-drawer-close"
                aria-label="بستن منوی اصلی"
                onClick={() => setMobileNavOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="olive-nav-drawer-search"
              action="/search"
              method="get"
              role="search"
              onSubmit={() => setMobileNavOpen(false)}
            >
              <input
                type="search"
                name="q"
                placeholder="نام قطعه، مدل موتور یا کد فنی..."
                aria-label="جستجوی قطعه"
              />
              <button type="submit" aria-label="جستجو">
                <Search size={16} />
              </button>
            </form>

            <div className="olive-nav-drawer-scroll">
              <div className="olive-nav-drawer-group">
                <span className="olive-nav-drawer-label">دسترسی سریع</span>
                <Link
                  href="/"
                  className={`olive-nav-drawer-link ${pathname === "/" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Home size={18} />
                  <span>صفحه اصلی</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href="/shop"
                  className={`olive-nav-drawer-link ${isShopActive ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Store size={18} />
                  <span>فروشگاه کامل قطعات</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href="/search"
                  className={`olive-nav-drawer-link ${pathname === "/search" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <PackageSearch size={18} />
                  <span>قطعه‌یاب هوشمند و مدل موتور</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href="/fitment"
                  className={`olive-nav-drawer-link ${pathname === "/fitment" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Wrench size={18} />
                  <span>جدول تناسب فنی قطعات</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <button
                  type="button"
                  className="olive-nav-drawer-link is-accent"
                  onClick={() => {
                    setMobileNavOpen(false);
                    window.dispatchEvent(new CustomEvent("shifter:open-visual-search"));
                  }}
                >
                  <Camera size={18} />
                  <span>جستجوی تصویری قطعه با دوربین</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </button>
              </div>

              <div className="olive-nav-drawer-group">
                <div className="olive-nav-drawer-label-row">
                  <span className="olive-nav-drawer-label">دسته‌بندی محصولات</span>
                  <button
                    type="button"
                    className="olive-nav-drawer-allcats"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setDrawerOpen(true);
                    }}
                  >
                    <Layers size={13} />
                    <span>مشاهده همه دسته‌ها</span>
                  </button>
                </div>
                <div className="olive-nav-drawer-cat-chips">
                  {QUICK_MOBILE_CATEGORIES.map((cat) => (
                    <Link
                      key={cat.href}
                      href={cat.href}
                      className="olive-nav-drawer-cat-chip"
                      onClick={() => setMobileNavOpen(false)}
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="olive-nav-drawer-group">
                <span className="olive-nav-drawer-label">خرید و حساب کاربری</span>
                <Link
                  href="/cart"
                  className={`olive-nav-drawer-link ${pathname === "/cart" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <ShoppingCart size={18} />
                  <span>سبد خرید</span>
                  {cartCount > 0 ? (
                    <span className="olive-nav-drawer-badge">{formattedCartCount}</span>
                  ) : (
                    <ChevronLeft size={15} className="olive-nav-chevron" />
                  )}
                </Link>
                <Link
                  href="/order-tracking"
                  className={`olive-nav-drawer-link ${pathname === "/order-tracking" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Heart size={18} />
                  <span>پیگیری سفارش</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href="/account"
                  className={`olive-nav-drawer-link ${pathname === "/account" ? "is-active" : ""}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <User size={18} />
                  <span>حساب کاربری و علاقه‌مندی‌ها</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
              </div>

              <div className="olive-nav-drawer-group">
                <span className="olive-nav-drawer-label">پشتیبانی و راهنما</span>
                <Link
                  href={infoPageHref("contact")}
                  className="olive-nav-drawer-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Headset size={18} />
                  <span>تماس با ما</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href={infoPageHref("returns")}
                  className="olive-nav-drawer-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <RefreshCw size={18} />
                  <span>شرایط بازگشت و اصالت کالا</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
                <Link
                  href={infoPageHref("faq")}
                  className="olive-nav-drawer-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <HelpCircle size={18} />
                  <span>پرسش‌های متداول</span>
                  <ChevronLeft size={15} className="olive-nav-chevron" />
                </Link>
              </div>
            </div>

            <div className="olive-nav-drawer-foot">
              <a href="tel:09129240735" className="olive-nav-drawer-call">
                <Phone size={16} />
                <div>
                  <strong>مشاوره و تماس مستقیم: ۰۹۱۲۹۲۴۰۷۳۵</strong>
                  <span>۹ تا ۱۸ تلفنی · ۲۴ ساعته آنلاین</span>
                </div>
              </a>
            </div>
          </aside>
        </div>
      ) : null}

      {drawerOpen ? (
        <div
          className="shifter-drawer-backdrop shifter-mega-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="منوی دسته‌بندی قطعات شیفتر یدک"
          onClick={() => setDrawerOpen(false)}
        >
          <div className="shifter-mega-modal" onClick={(e) => e.stopPropagation()}>
            <div className="shifter-mega-topbar">
              <div className="shifter-mega-title">
                <span className="shifter-mega-dot" aria-hidden="true" />
                <strong>دسته‌بندی قطعات شیفتر یدک</strong>
                <small>
                  {new Intl.NumberFormat("fa-IR").format(categories.length)} دسته · ۱۰٬۴۴۳ کالا
                </small>
              </div>

              <div className="shifter-mega-search">
                <Search size={15} />
                <input
                  type="search"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="جستجو در دسته‌بندی‌ها یا مدل موتور (مثلاً: کلیک، فلاپ، لنت)..."
                  aria-label="جستجوی دسته‌بندی"
                />
                {catSearch ? (
                  <button
                    type="button"
                    onClick={() => setCatSearch("")}
                    className="shifter-mega-search-clear"
                    aria-label="پاک کردن جستجو"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>

              <div className="shifter-mega-actions">
                <Link
                  href="/search"
                  onClick={() => setDrawerOpen(false)}
                  className="shifter-mega-action-link"
                >
                  <PackageSearch size={14} />
                  <span>قطعه‌یاب هوشمند</span>
                </Link>
                <Link
                  href="/shop"
                  onClick={() => setDrawerOpen(false)}
                  className="shifter-mega-action-link is-dark"
                >
                  <Store size={14} />
                  <span>فروشگاه و سرچ پیشرفته</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="shifter-mega-close"
                  aria-label="بستن منو"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="shifter-mega-body">
              <aside className="shifter-mega-rail" role="tablist" aria-label="سرگروه‌های اصلی">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedParentId === null && !catSearch}
                  onMouseEnter={() => {
                    if (!catSearch) setSelectedParentId(null);
                  }}
                  onClick={() => {
                    setCatSearch("");
                    setSelectedParentId(null);
                  }}
                  className={`shifter-mega-rail-item ${selectedParentId === null && !catSearch ? "is-active" : ""}`}
                >
                  <span className="shifter-mega-rail-label">
                    <Grid size={14} />
                    <span>پرتکرارترین دسته‌ها</span>
                  </span>
                  <span className="shifter-mega-rail-count">۳۶</span>
                </button>

                {megaGroups.map((group) => {
                  const isActive = selectedParentId === group.id && !catSearch;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onMouseEnter={() => {
                        if (!catSearch) setSelectedParentId(group.id);
                      }}
                      onClick={() => {
                        setCatSearch("");
                        setSelectedParentId(group.id);
                      }}
                      className={`shifter-mega-rail-item ${isActive ? "is-active" : ""}`}
                    >
                      <span className="shifter-mega-rail-label">
                        <Layers size={14} />
                        <span>{group.displayLabel}</span>
                      </span>
                      <span className="shifter-mega-rail-count">
                        {new Intl.NumberFormat("fa-IR").format(group.count)}
                      </span>
                    </button>
                  );
                })}
              </aside>

              <div className="shifter-mega-detail">
                <div className="shifter-mega-detail-head">
                  <div className="shifter-mega-detail-title">
                    <strong>
                      {catSearch.trim()
                        ? `نتایج جستجو برای «${catSearch.trim()}»`
                        : activeParentCategory
                          ? activeParentCategory.name
                          : "پرتکرارترین دسته‌بندی‌های قطعات موتورسیکلت"}
                    </strong>
                    <span>
                      {new Intl.NumberFormat("fa-IR").format(filteredCategories.length)} زیرشاخه فعال
                    </span>
                  </div>

                  <Link
                    href={
                      activeParentCategory
                        ? `/product-category/${encodeSlugPath(activeParentCategory.rawSlug || activeParentCategory.slug)}`
                        : "/shop"
                    }
                    onClick={() => setDrawerOpen(false)}
                    className="shifter-mega-view-all"
                  >
                    <span>
                      {activeParentCategory
                        ? `مشاهده همه کالاهای این بخش (${new Intl.NumberFormat("fa-IR").format(activeParentCategory.count)})`
                        : "مشاهده همه کالاهای فروشگاه"}
                    </span>
                    <ChevronLeft size={14} />
                  </Link>
                </div>

                {categoriesLoading && categories.length === 0 ? (
                  <div className="shifter-mega-empty">
                    <p>در حال دریافت دسته‌بندی‌ها...</p>
                  </div>
                ) : filteredCategories.length > 0 ? (
                  <div className="shifter-mega-grid">
                    {filteredCategories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/product-category/${encodeSlugPath(cat.rawSlug || cat.slug)}`}
                        onClick={() => setDrawerOpen(false)}
                        className="shifter-mega-card"
                      >
                        <span className="shifter-mega-card-name">{cat.name}</span>
                        <span className="shifter-mega-card-meta">
                          <b>{new Intl.NumberFormat("fa-IR").format(cat.count)}</b>
                          <ChevronLeft size={13} />
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : categoriesLoadError ? (
                  <div className="shifter-mega-empty">
                    <p>دسته‌بندی‌ها بارگذاری نشدند</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategories([]);
                        setCategoriesLoaded(false);
                      }}
                      className="shifter-mega-reset-btn"
                    >
                      تلاش دوباره
                    </button>
                  </div>
                ) : (
                  <div className="shifter-mega-empty">
                    <p>دسته‌بندی منطبق با عبارت «{catSearch}» یافت نشد.</p>
                    <button
                      type="button"
                      onClick={() => setCatSearch("")}
                      className="shifter-mega-reset-btn"
                    >
                      نمایش همه دسته‌بندی‌ها
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
