// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Layers, PackageCheck } from "lucide-react";
import { listCatalogWithMeta, listAllCategories } from "@/lib/catalog";
import {
  INDEXABLE_ROBOTS,
  SITE_URL,
  canonicalCategoryUrl,
  canonicalProductUrl,
  decodeMulti,
  encodeSlugPath,
  isTestCatalogProduct,
} from "@/lib/seo-helpers";
import AddToCartButton from "../../cart/add-to-cart-button";
import ShoppingFlowHeader from "../../shopping/flow-header";
import ProductArt from "../../shopping/product-art";

export const dynamic = "force-dynamic";

type CategoryArchiveProps = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
};

const CATEGORY_TITLES: Record<string, { title: string; seoDesc: string }> = {
  "riding-gear": {
    title: "تجهیزات موتورسواری",
    seoDesc:
      "خرید انواع تجهیزات موتورسواری، کلاه کاسکت، دستکش و کاپشن موتور با ضمانت اصالت و جدول سایزبندی از شیفتر یدک.",
  },
  "rider-gear": {
    title: "لوازم موتورسوار",
    seoDesc:
      "خرید انواع تجهیزات موتورسواری، کلاه کاسکت، دستکش و کاپشن موتور با ضمانت اصالت و جدول سایزبندی از شیفتر یدک.",
  },
  helmet: {
    title: "کلاه کاسکت موتورسیکلت",
    seoDesc:
      "خرید بهترین مدل‌های کلاه کاسکت فک‌ثابت، فک‌متحرک و کراسی استاندارد با ارسال سریع از شیفتر یدک.",
  },
  "motorcycle-helmets": {
    title: "کلاه ایمنی موتورسیکلت",
    seoDesc:
      "خرید بهترین مدل‌های کلاه کاسکت فک‌ثابت، فک‌متحرک و کراسی استاندارد با ارسال سریع از شیفتر یدک.",
  },
  gloves: {
    title: "دستکش موتورسواری",
    seoDesc:
      "انواع دستکش موتورسواری شهری، چهارفصل و پروتکتوردار حرفه‌ای در فروشگاه شیفتر یدک.",
  },
  "spare-parts": {
    title: "لوازم یدکی موتورسیکلت",
    seoDesc:
      "فروشگاه تخصصی لوازم یدکی اصلی هوندا کلیک، بنلی، آپاچی، پالس، یاماها و CG125 در شیفتر یدک.",
  },
  "motorcycle-spare-parts": {
    title: "لوازم یدکی موتورسیکلت",
    seoDesc:
      "فروشگاه تخصصی لوازم یدکی اصلی هوندا کلیک، بنلی، آپاچی، پالس، یاماها و CG125 در شیفتر یدک.",
  },
  brakes: {
    title: "سیستم ترمز و لنت موتورسیکلت",
    seoDesc:
      "خرید لنت ترمز جلو و عقب سرامیکی و نیمه‌فلزی، دیسک و کلیپر اصلی موتورسیکلت در شیفتر یدک.",
  },
  "motorcycle-brake-safety": {
    title: "ترمز و ایمنی موتورسیکلت",
    seoDesc:
      "خرید لنت ترمز جلو و عقب سرامیکی و نیمه‌فلزی، دیسک و کلیپر اصلی موتورسیکلت در شیفتر یدک.",
  },
  transmission: {
    title: "سیستم انتقال قدرت، زنجیر و خورشیدی",
    seoDesc:
      "خرید ست زنجیر و خورشیدی، تسمه CVT و صفحه کلاچ اصلی انواع موتورسیکلت با جدول تناسب فنی در شیفتر یدک.",
  },
  "motorcycle-power-transmission": {
    title: "انتقال قدرت موتورسیکلت",
    seoDesc:
      "خرید ست زنجیر و خورشیدی، تسمه CVT و صفحه کلاچ اصلی انواع موتورسیکلت با جدول تناسب فنی در شیفتر یدک.",
  },
  electrical: {
    title: "برق، شمع، کوئل و باتری موتورسیکلت",
    seoDesc:
      "خرید قطعات برقی، شمع ایریدیوم، سرشمع، کوئل، استاتور و باتری موتورسیکلت با ضمانت اصالت.",
  },
  "motorcycle-electrical-system": {
    title: "سیستم برق موتورسیکلت",
    seoDesc:
      "خرید قطعات برقی، شمع ایریدیوم، سرشمع، کوئل، استاتور و باتری موتورسیکلت با ضمانت اصالت.",
  },
  accessories: {
    title: "اکسسوری و تجهیزات جانبی موتورسیکلت",
    seoDesc:
      "خرید آینه، قفل دیسک، طلق، باکس و تجهیزات جانبی موتورسیکلت با ارسال سریع از شیفتر یدک.",
  },
  "motorcycle-accessories-sport": {
    title: "اکسسوری و اسپرت موتورسیکلت",
    seoDesc:
      "خرید آینه، قفل دیسک، طلق، باکس و تجهیزات جانبی موتورسیکلت با ارسال سریع از شیفتر یدک.",
  },
  consumables: {
    title: "قطعات مصرفی و سرویس دوره‌ای موتورسیکلت",
    seoDesc:
      "خرید شمع، فیلتر هوا، فیلتر روغن، لنت ترمز و روغن موتور اصلی با تضمین اصالت در شیفتر یدک.",
  },
  "motorcycle-consumables-service": {
    title: "مصرفی و سرویس موتورسیکلت",
    seoDesc:
      "خرید شمع، فیلتر هوا، فیلتر روغن، لنت ترمز و روغن موتور اصلی با تضمین اصالت در شیفتر یدک.",
  },
};

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";

// Legacy/alias slugs that are not real categories in the live taxonomy.
// They permanently redirect to the canonical category so ranking signals
// consolidate instead of splitting across duplicate URLs.
const LEGACY_CATEGORY_ALIASES: Record<string, string> = {
  "riding-gear": "rider-gear",
  helmet: "motorcycle-helmets",
  helmets: "motorcycle-helmets",
  gloves: "rider-gear",
  "spare-parts": "motorcycle-spare-parts",
  brakes: "motorcycle-brake-safety",
  transmission: "motorcycle-power-transmission",
  "chain-sprocket": "motorcycle-power-transmission",
  electrical: "motorcycle-electrical-system",
  accessories: "motorcycle-accessories-sport",
  consumables: "motorcycle-consumables-service",
};

export async function generateMetadata({
  params,
  searchParams,
}: CategoryArchiveProps): Promise<Metadata> {
  const { slug } = await params;
  const qParams = await searchParams;
  const pageNum = Math.max(1, Number(qParams.page ?? "1") || 1);
  const leafRaw = slug[slug.length - 1] ?? "motorcycle-spare-parts";
  const leaf = decodeMulti(leafRaw);
  const categories = await listAllCategories();
  const slugKey = (value: string) => decodeMulti(value).toLocaleLowerCase("fa-IR");
  const matchedCat = categories.find((category) =>
    [category.slug, category.rawSlug ?? ""].some((value) => value && slugKey(value) === slugKey(leaf)),
  );
  if (!matchedCat && !LEGACY_CATEGORY_ALIASES[slugKey(leaf)]) {
    return { title: "دسته‌بندی پیدا نشد", robots: { index: false, follow: false } };
  }
  const categoryQuery = matchedCat?.rawSlug || matchedCat?.slug || leaf;
  const catalogRes = await listCatalogWithMeta({
    category: categoryQuery,
    q: qParams.q,
    limit: 60,
    page: pageNum,
    includeOutOfStock: true,
  });

  const meta = CATEGORY_TITLES[matchedCat?.slug ?? leaf] ?? {
    title: matchedCat ? matchedCat.name : `دسته‌بندی ${leaf}`,
    seoDesc:
      "خرید آنلاین قطعات و لوازم یدکی اصلی موتورسیکلت با ضمانت اصالت کالا، کد فنی OEM و ارسال سریع از شیفتر یدک.",
  };
  const canonicalBase = canonicalCategoryUrl(matchedCat?.rawSlug || matchedCat?.slug || slug);
  const canonicalUrl = pageNum > 1 ? `${canonicalBase}?page=${pageNum}` : canonicalBase;
  const pageSuffix = pageNum > 1 ? ` | صفحه ${new Intl.NumberFormat("fa-IR").format(pageNum)}` : "";
  const shouldIndex =
    Boolean(matchedCat) &&
    !qParams.q &&
    !qParams.sort &&
    (catalogRes.totalCount > 0 || catalogRes.items.length > 0);

  return {
    title: `قیمت و خرید ${meta.title}${pageSuffix}`,
    description: `${meta.seoDesc}${pageSuffix}`,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        "fa-IR": canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      url: canonicalUrl,
      siteName: "شیفتر یدک",
      title: `قیمت و خرید ${meta.title}${pageSuffix} | شیفتر یدک`,
      description: `${meta.seoDesc}${pageSuffix}`,
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `قیمت و خرید ${meta.title} | شیفتر یدک`,
        },
      ],
    },
    robots: shouldIndex ? INDEXABLE_ROBOTS : { index: false, follow: true },
  };
}

export default async function ProductCategoryArchivePage({ params, searchParams }: CategoryArchiveProps) {
  const { slug } = await params;
  const qParams = await searchParams;
  const leaf = decodeMulti(slug[slug.length - 1] ?? "motorcycle-spare-parts");
  const pageNum = Math.max(1, Number(qParams.page ?? "1") || 1);

  const categories = await listAllCategories();
  const slugKey = (value: string) => decodeMulti(value).toLocaleLowerCase("fa-IR");
  const matchedCat = categories.find((c) =>
    [c.slug, c.rawSlug ?? ""].some((value) => value && slugKey(value) === slugKey(leaf)),
  );

  // SEO consolidation: every category has exactly one canonical URL. Alias
  // paths (nested variants, legacy slugs) 301-redirect to it; unknown slugs 404.
  const preserveQuery = new URLSearchParams();
  if (qParams.q) preserveQuery.set("q", qParams.q);
  if (qParams.sort) preserveQuery.set("sort", qParams.sort);
  if (pageNum > 1) preserveQuery.set("page", String(pageNum));
  const queryString = preserveQuery.toString();
  const querySuffix = queryString ? `?${queryString}` : "";
  if (matchedCat) {
    const canonicalPath = `/product-category/${encodeSlugPath(matchedCat.rawSlug || matchedCat.slug)}`;
    const requestedPath = `/product-category/${encodeSlugPath(slug.join("/"))}`;
    if (requestedPath !== canonicalPath) {
      permanentRedirect(`${canonicalPath}${querySuffix}`);
    }
  } else {
    const aliasTarget = LEGACY_CATEGORY_ALIASES[slugKey(leaf)];
    const aliasCat = aliasTarget
      ? categories.find((c) =>
          [c.slug, c.rawSlug ?? ""].some((value) => value && slugKey(value) === slugKey(aliasTarget)),
        )
      : undefined;
    if (aliasCat) {
      permanentRedirect(
        `/product-category/${encodeSlugPath(aliasCat.rawSlug || aliasCat.slug)}${querySuffix}`,
      );
    }
    notFound();
  }

  // The store root ("motorcycle spare parts") overview lists the entire catalog,
  // including out-of-stock items, so the full product count is shown.
  const isStoreRoot = (matchedCat?.slug ?? leaf) === "motorcycle-spare-parts";
  const catalogRes = await listCatalogWithMeta({
    category: isStoreRoot ? undefined : leaf,
    q: qParams.q,
    limit: 60,
    page: pageNum,
    includeOutOfStock: true,
  });
  const meta = CATEGORY_TITLES[matchedCat?.slug ?? leaf] ?? {
    title: matchedCat ? matchedCat.name : `دسته‌بندی ${leaf}`,
    seoDesc: "مشاهده و خرید آنلاین قطعات و تجهیزات موتورسیکلت با ضمانت اصالت کالا",
  };

  const products = catalogRes.items;
  const totalCount = catalogRes.totalCount;

  const sortedProducts = [...products].sort((a, b) => {
    if (qParams.sort === "price-low") return a.priceToman - b.priceToman;
    if (qParams.sort === "price-high") return b.priceToman - a.priceToman;
    return 0;
  });

  const seoProducts = sortedProducts.filter((p) => !isTestCatalogProduct(p));
  const inStockPrices = seoProducts
    .filter((p) => p.stockStatus === "in_stock" && p.priceToman > 0)
    .map((p) => p.priceToman);
  const minPrice = inStockPrices.length > 0 ? Math.min(...inStockPrices) : 180_000;
  const maxPrice = inStockPrices.length > 0 ? Math.max(...inStockPrices) : 4_850_000;

  const directSubCategories = matchedCat
    ? categories.filter((c) => Number(c.parentId ?? 0) === Number(matchedCat.id) && c.count > 0)
    : [];
  const subCategories = directSubCategories.length > 0
    ? directSubCategories
    : categories.filter((c) => Number(c.parentId ?? 0) === 0 && c.count > 0).slice(0, 18);

  const canonicalUrl = canonicalCategoryUrl(matchedCat?.rawSlug || matchedCat?.slug || slug);
  const encodedCurrentSlug = encodeSlugPath(slug.join("/"));

  const categoryFaqs = [
    {
      q: `بازه قیمت ${meta.title} در شیفتر یدک چقدر است؟`,
      a: `قیمت ${meta.title} در فروشگاه شیفتر یدک بسته به برند سازنده و مدل موتورسیکلت از ${formatMoney(minPrice)} شروع شده و تا ${formatMoney(maxPrice)} متغیر است. تمامی کالاهای موجود با قیمت روز و ضمانت اصالت عرضه می‌شوند.`,
    },
    {
      q: `چگونه از سازگاری ${meta.title} با مدل موتورسیکلت خودم مطمئن شوم؟`,
      a: `روی هر محصول کد فنی (OEM SKU) و مدل موتورسیکلت سازگار درج شده است. همچنین می‌توانید از بخش «جدول تناسب و قطعات مشترک» (/fitment) یا «قطعه‌یاب هوشمند» (/find-parts) سازگاری قطعه را بررسی کنید.`,
    },
  ];

  const categoryGraphJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: `${meta.title} | شیفتر یدک`,
        description: meta.seoDesc,
        inLanguage: "fa-IR",
      },
      {
        "@type": "ItemList",
        "@id": `${canonicalUrl}#itemlist`,
        name: meta.title,
        numberOfItems: seoProducts.length,
        itemListElement: seoProducts.slice(0, 24).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: p.name,
          url: canonicalProductUrl(p.slug),
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "خانه",
            item: "https://shifteryadak.ir",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "فروشگاه",
            item: "https://shifteryadak.ir/shop",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: meta.title,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: categoryFaqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <main className="shopping-page search-page" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(categoryGraphJsonLd) }}
      />
      <ShoppingFlowHeader />

      <nav className="shifter-breadcrumb" aria-label="مسیر دسته‌بندی">
        <Link href="/">خانه</Link>
        <span>/</span>
        <Link href="/search">فروشگاه و سرچ پیشرفته</Link>
        <span>/</span>
        <strong>{meta.title}</strong>
      </nav>

      <section className="search-intro shifter-hero-banner" aria-labelledby="cat-title">
        <div className="search-intro-copy">
          <span className="search-intro-icon">
            <Layers aria-hidden="true" size={21} />
          </span>
          <span className="shopping-eyebrow">دسته‌بندی تخصصی قطعات شیفتر یدک</span>
          <h1 id="cat-title">{meta.title}</h1>
          <p>{meta.seoDesc}</p>
        </div>

        {subCategories.length > 0 ? (
          <div className="shifter-category-scroller">
            <Link href="/search" className="shifter-cat-chip">
              همه دسته‌ها و سرچ پیشرفته
            </Link>
            {subCategories.map((sub) => (
              <Link
                key={sub.id}
                href={`/product-category/${encodeSlugPath(sub.rawSlug || sub.slug)}`}
                className={`shifter-cat-chip ${sub.slug === leaf ? "active" : ""}`}
              >
                <span>{sub.name}</span>
                <small>({new Intl.NumberFormat("fa-IR").format(sub.count)})</small>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <section className="search-results-panel" style={{ marginTop: "1.25rem" }}>
        <div className="catalog-results-toolbar">
          <div className="catalog-results-count">
            <PackageCheck size={18} style={{ color: "#465a28" }} />
            <strong>{new Intl.NumberFormat("fa-IR").format(totalCount)} کالا در این بخش</strong>
          </div>
          <div className="shifter-sort-pills">
            <Link href={`/product-category/${encodedCurrentSlug}`} className={`shifter-sort-pill ${!qParams.sort ? "active" : ""}`}>
              پیشنهادی
            </Link>
            <Link href={`/product-category/${encodedCurrentSlug}?sort=price-low`} className={`shifter-sort-pill ${qParams.sort === "price-low" ? "active" : ""}`}>
              ارزان‌ترین
            </Link>
            <Link href={`/product-category/${encodedCurrentSlug}?sort=price-high`} className={`shifter-sort-pill ${qParams.sort === "price-high" ? "active" : ""}`}>
              گران‌ترین
            </Link>
          </div>
        </div>

        <div className="shopping-product-grid" role="list">
          {sortedProducts.map((product) => {
            const outOfStock = product.stockStatus === "out_of_stock";
            const encodedProdSlug = encodeSlugPath(product.slug);
            return (
              <article
                key={product.id}
                className="shopping-product-card shifter-animated-card"
                role="listitem"
              >
                <Link href={`/product/${encodedProdSlug}`} style={{ textDecoration: "none" }}>
                  <ProductArt
                    sku={product.sku}
                    category={product.category}
                    imageUrl={product.imageUrl}
                    alt={product.name}
                  />
                </Link>
                <div className="shopping-product-top">
                  <span className={outOfStock ? "stock-pill out" : "stock-pill"}>
                    {outOfStock ? "ناموجود" : "موجود در انبار"}
                  </span>
                  <span className="sku-pill product-category-pill">
                    {product.category}
                  </span>
                </div>
                <h3>
                  <Link href={`/product/${encodedProdSlug}`} style={{ color: "inherit", textDecoration: "none" }}>
                    {product.name}
                  </Link>
                </h3>
                <div className="shopping-product-footer">
                  {!outOfStock &&
                  product.salePriceToman &&
                  product.regularPriceToman &&
                  product.salePriceToman > 0 &&
                  product.salePriceToman < product.regularPriceToman ? (
                    <div className="shifter-card-price" style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                        <strong style={{ color: "#dc2626" }}>{formatMoney(product.priceToman)}</strong>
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
                          ٪{new Intl.NumberFormat("fa-IR").format(
                            Math.round(
                              product.discountPercent && product.discountPercent > 0
                                ? product.discountPercent
                                : (((product.regularPriceToman - product.salePriceToman) /
                                    (product.regularPriceToman || 1)) * 100),
                            ),
                          )}
                        </span>
                      </span>
                      <span style={{ fontSize: "0.78rem", color: "#94a3b8", textDecoration: "line-through", fontWeight: 400 }}>
                        {formatMoney(product.regularPriceToman)}
                      </span>
                    </div>
                  ) : (
                    <strong className="shifter-card-price">
                      {outOfStock ? "تماس بگیرید" : formatMoney(product.priceToman)}
                    </strong>
                  )}
                  <div className="shopping-product-actions">
                    <AddToCartButton
                      productId={product.id}
                      maxQuantity={product.quantity}
                      disabled={outOfStock}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {totalCount > sortedProducts.length * pageNum ? (
          <div style={{ display: "flex", justifyContent: "center", margin: "1.4rem 0 0.4rem" }}>
            <Link
              href={`/product-category/${encodedCurrentSlug}?page=${pageNum + 1}${qParams.sort ? `&sort=${qParams.sort}` : ""}`}
              className="shifter-sort-pill"
              style={{ padding: "0.6rem 1.6rem", fontWeight: 800, border: "1px solid #465a28", color: "#334420", background: "#ebf1df" }}
            >
              مشاهده بیشتر ↙
            </Link>
          </div>
        ) : null}

        <noscript>
          <nav aria-label="بخش‌های تخصصی مرتبط">
            <Link href="/fitment">جدول تناسب قطعات مشترک</Link>
            <Link href="/price-index">شاخص روزانه قیمت قطعات</Link>
            <Link href="/diagnose">عیب‌یاب مکانیکی موتورسیکلت</Link>
            <Link href="/guide">دانشنامه تعمیر و نگهداری</Link>
          </nav>
        </noscript>
      </section>
    </main>
  );
}
