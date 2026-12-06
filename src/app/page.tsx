// Author: @mabae / ahura
import Link from "next/link";
import { INDEXABLE_ROBOTS, encodeSlugPath, isTestCatalogProduct } from "@/lib/seo-helpers";
import { getLiveProductsFallback } from "@/lib/catalog";
import ShoppingFlowHeader from "./shopping/flow-header";
import OliveHomeStorefront, {
  type OliveHomeProduct,
} from "@/components/home/olive-home-storefront";

export const dynamic = "force-dynamic";

type LiveCatalogProduct = OliveHomeProduct;

function normalizeLiveHomeProducts(items: LiveCatalogProduct[]): LiveCatalogProduct[] {
  return items
    .filter(
      (product) =>
        !isTestCatalogProduct(product) &&
        product.stockStatus === "in_stock" &&
        Number(product.priceToman) > 0 &&
        Boolean(product.slug),
    )
    .map((product) => ({
      ...product,
      quantity:
        Number.isFinite(Number(product.quantity)) && Number(product.quantity) > 0
          ? Number(product.quantity)
          : 10,
    }));
}

async function fetchHomeProducts(sort: string): Promise<LiveCatalogProduct[]> {
  const apiBase = (process.env.SHIFTERY_API_BASE_URL || "https://shifteryadak.ir").replace(/\/$/, "");
  // Prefer smart-search first so live sales-desc bestsellers stay ordered accurately on public preview
  try {
    const smartRes = await fetch(
      `${apiBase}/api/smart-search?page=1&sort=${encodeURIComponent(sort)}&perPage=24&instock=1`,
      {
        cache: "no-store",
        headers: { "User-Agent": "ShifterPreview/1.0" },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (smartRes.ok) {
      const smartPayload = (await smartRes.json()) as { products?: LiveCatalogProduct[] };
      const normalized = normalizeLiveHomeProducts(smartPayload.products ?? []);
      if (normalized.length > 0) return normalized;
    }
  } catch {
    // Fall back to direct v1 catalog endpoint below
  }

  try {
    const response = await fetch(
      `${apiBase}/api/v1/catalog/products?limit=24&page=1&sort=${encodeURIComponent(sort)}&include_out_of_stock=false`,
      {
        cache: "no-store",
        headers: { "User-Agent": "ShifterPreview/1.0" },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) return [];
    const payload = (await response.json()) as { items?: LiveCatalogProduct[] };
    return normalizeLiveHomeProducts(payload.items ?? []);
  } catch {
    return [];
  }
}

async function getFeaturedProducts(): Promise<LiveCatalogProduct[]> {
  const bestSellers = await fetchHomeProducts("sales-desc");
  let pool = bestSellers.length >= 8 ? bestSellers : await fetchHomeProducts("newest");
  if (pool.length === 0) {
    pool = getLiveProductsFallback()
      .filter(
        (product) =>
          !isTestCatalogProduct(product) &&
          product.stockStatus === "in_stock" &&
          product.quantity > 0 &&
          product.priceToman > 0 &&
          Boolean(product.slug),
      )
      .slice(0, 40)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        sku: p.sku,
        brand: p.brand,
        bikeModel: p.bikeModel,
        priceToman: p.priceToman,
        regularPriceToman: p.regularPriceToman,
        salePriceToman: p.salePriceToman,
        discountPercent: p.discountPercent,
        quantity: p.quantity,
        stockStatus: p.stockStatus,
        imageUrl: p.imageUrl,
      }));
  }
  const withPhotos = pool.filter(
    (p) => Boolean(p.imageUrl) && !String(p.imageUrl).endsWith("/shiftery-logo.png"),
  );
  const selected = (withPhotos.length >= 8 ? withPhotos : pool).slice(0, 8);
  return selected;
}

export const metadata = {
  title: { absolute: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک" },
  description:
    "خرید قطعات موتور و لوازم یدکی اصلی موتورسیکلت با ضمانت اصالت، کد فنی OEM و ارسال سریع؛ بیش از ۱۰٬۰۰۰ قطعه برای هوندا کلیک، یاماها، آپاچی، پالس و CG125.",
  alternates: {
    canonical: "https://shifteryadak.ir/",
    languages: {
      "fa-IR": "https://shifteryadak.ir/",
      "x-default": "https://shifteryadak.ir/",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://shifteryadak.ir/",
    siteName: "شیفتر یدک",
    title: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک",
    description:
      "خرید قطعات موتور و لوازم یدکی اصلی موتورسیکلت با ضمانت اصالت، کد فنی OEM و ارسال سریع به سراسر ایران از فروشگاه شیفتر یدک.",
  },
  robots: INDEXABLE_ROBOTS,
};

const CORE_CATEGORIES = [
  { name: "قطعات یدکی موتورسیکلت", href: "/product-category/motorcycle-spare-parts" },
  { name: "لنت و سیستم ترمز", href: "/product-category/motorcycle-brake-safety" },
  { name: "زنجیر، خورشیدی و انتقال قدرت", href: "/product-category/motorcycle-power-transmission" },
  { name: "شمع، باتری و برق موتور", href: "/product-category/motorcycle-electrical-system" },
  { name: "سیلندر، پیستون و قطعات انجین", href: "/product-category/motorcycle-engine-parts" },
  { name: "کمک فنر و سیستم تعلیق", href: "/product-category/motorcycle-suspension" },
  { name: "فلاپ، قاب و قطعات بدنه", href: "/product-category/motorcycle-body-parts" },
  { name: "لاستیک، تیوب و رینگ", href: "/product-category/motorcycle-wheels-tires" },
  { name: "لوازم مصرفی و روغن موتور", href: "/product-category/motorcycle-consumables-service" },
  { name: "کلاه ایمنی و تجهیزات موتورسواری", href: "/product-category/motorcycle-helmets" },
  { name: "دستکش، کاپشن و پروتکتور", href: "/product-category/rider-gear" },
  { name: "اکسسوری، طلق، قفل و باکس", href: "/product-category/motorcycle-accessories-sport" },
];

const MODEL_FITMENT_HUBS = [
  { name: "قطعات یدکی هوندا کلیک (Honda Click 125i / 150i)", href: "/product-category/click-parts" },
  { name: "قطعات یدکی هوندا ۱۲۵ و ۱۵۰ و ۲۰۰", href: "/product-category/honda-125-parts" },
  { name: "قطعات یدکی تی‌وی‌اس آپاچی (TVS Apache RTR 180 / 200)", href: "/product-category/apache-parts" },
  { name: "قطعات یدکی هوندا ADV 150 / 160", href: "/product-category/adv-parts" },
  { name: "قطعات یدکی هوندا PCX 150 / 160", href: "/product-category/pcx-parts" },
  { name: "قطعات یدکی یاماها آیروکس (Yamaha Aerox 155)", href: "/product-category/aerox-parts" },
];

const HOMEPAGE_FAQS = [
  {
    q: "چگونه قطعه سازگار با مدل دقیق موتورسیکلت خودم را در شیفتر یدک پیدا کنم؟",
    a: "در شیفتر یدک می‌توانید از انتخابگر دو مرحله‌ای برند و مدل موتور در بالای صفحه استفاده کنید، در بخش «قطعه‌یاب هوشمند» عکس قطعه فرسوده را آپلود کنید، یا در پایگاه داده باز تناسب قطعات (/fitment) جدول جایگزینی و کد فنی (OEM SKU) قطعات مشترک بین مدل‌ها را مشاهده نمایید.",
  },
  {
    q: "آیا قطعات یدکی عرضه‌شده در شیفتر یدک ضمانت اصالت و بازگشت کالا دارند؟",
    a: "بله، تمامی قطعات اصلی (OEM) و برندهای معتبر در شیفتر یدک با تضمین اصالت کالا عرضه می‌شوند و شامل ۱۰ روز ضمانت بازگشت کالا و تطابق با مشخصات فنی ثبت‌شده هستند.",
  },
  {
    q: "زمان ارسال سفارش‌ها در تهران و شهرستان‌ها و شرایط ارسال رایگان چگونه است؟",
    a: "سفارش‌های شهر تهران از طریق پیک موتوری اختصاصی در سریع‌ترین زمان تحویل می‌شوند و سفارش‌های سراسر کشور از طریق پست پیشتاز و شرکت‌های حمل‌ونقل معتبر ظرف ۱ تا ۳ روز کاری ارسال می‌گردند. سفارش‌های بالای ۴۰ میلیون تومان (۴۰٬۰۰۰٬۰۰۰ تومان) دارای ارسال رایگان به سراسر کشور هستند. هزینه بسته‌بندی ۷۰٬۰۰۰ تومان به‌صورت جداگانه روی فاکتور محاسبه می‌شود.",
  },
  {
    q: "تفاوت لنت ترمز سرامیکی و نیمه‌فلزی برای موتورسیکلت‌های شهری چیست؟",
    a: "لنت‌های سرامیکی صدای سوت کمتری تولید می‌کنند، گرد لنت کمتری روی رینگ به جا می‌گذارند و سایش کمتری روی دیسک ترمز دارند؛ در حالی که لنت‌های نیمه‌فلزی (Sintered) تحمل حرارتی بالاتری در ترمزگیری‌های سنگین دارند.",
  },
];

export default async function HomePage() {
  const featuredInStock = await getFeaturedProducts();

  const homepageGraphJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": "https://shifteryadak.ir/#webpage",
        url: "https://shifteryadak.ir",
        name: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک",
        isPartOf: { "@id": "https://shifteryadak.ir/#website" },
        about: { "@id": "https://shifteryadak.ir/#organization" },
        inLanguage: "fa-IR",
        description:
          "فروشگاه تخصصی شیفتر یدک؛ مرجع خرید قطعات یدکی اصلی، لوازم مصرفی، کلاه ایمنی و پایگاه داده تناسب قطعات موتورسیکلت.",
      },
      {
        "@type": "ItemList",
        "@id": "https://shifteryadak.ir/#categories",
        name: "دسته‌بندی‌های اصلی قطعات و تجهیزات موتورسیکلت",
        itemListElement: CORE_CATEGORIES.map((cat, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: cat.name,
          url: `https://shifteryadak.ir${cat.href}`,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": "https://shifteryadak.ir/#faq",
        mainEntity: HOMEPAGE_FAQS.map((item) => ({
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
    <main className="storefront-shell" dir="rtl">
      <h1 className="sr-only">فروشگاه اینترنتی شیفتر یدک، خرید قطعات یدکی موتورسیکلت</h1>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homepageGraphJsonLd) }}
      />
      <ShoppingFlowHeader />
      <OliveHomeStorefront products={featuredInStock} />
      <noscript>
        <nav aria-label="مسیرهای اصلی فروشگاه شیفتر یدک">
          <Link href="/shop">فروشگاه کامل قطعات</Link>
          <Link href="/find-parts">قطعه‌یاب تصویری و هوشمند</Link>
          <Link href="/fitment">جدول تناسب و قطعات مشترک</Link>
          <Link href="/price-index">شاخص روزانه قیمت قطعات</Link>
          <Link href="/diagnose">عیب‌یاب مکانیکی موتورسیکلت</Link>
          <Link href="/guide">دانشنامه و راهنمای تعمیر</Link>
          <Link href="/compare">مقایسه فنی قطعات</Link>
          {CORE_CATEGORIES.map((cat) => (
            <Link key={cat.href} href={cat.href}>
              {cat.name}
            </Link>
          ))}
          {MODEL_FITMENT_HUBS.map((hub) => (
            <Link key={hub.href} href={hub.href}>
              {hub.name}
            </Link>
          ))}
          {featuredInStock.map((prod) => (
            <Link key={prod.id} href={`/product/${encodeSlugPath(prod.slug)}`}>
              {prod.name}
            </Link>
          ))}
        </nav>
      </noscript>
    </main>
  );
}
