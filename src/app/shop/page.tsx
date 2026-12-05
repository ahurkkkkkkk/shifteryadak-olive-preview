// Author: @mabae / ahura
import { Suspense } from "react";
import Link from "next/link";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";
import FindPartsExperience from "../search/find-parts-experience";
import ShoppingFlowHeader from "../shopping/flow-header";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "فروشگاه و جستجوی پیشرفته قطعات موتورسیکلت",
  robots: INDEXABLE_ROBOTS,
  description:
    "جستجوی هوشمند، انتخاب بر اساس برند و مدل موتور، فیلتر کشور سازنده و جستجوی تصویری در بانک قطعات یدکی و تجهیزات موتورسیکلت شیفتر یدک.",
  alternates: {
    canonical: "https://shifteryadak.ir/shop",
    languages: {
      "fa-IR": "https://shifteryadak.ir/shop",
      "x-default": "https://shifteryadak.ir/shop",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://shifteryadak.ir/shop",
    siteName: "شیفتر یدک",
    title: "فروشگاه و جستجوی پیشرفته قطعات موتورسیکلت | شیفتر یدک",
    description:
      "جستجوی هوشمند، انتخاب بر اساس برند و مدل موتور، فیلتر کشور سازنده و جستجوی تصویری در بانک قطعات یدکی موتورسیکلت شیفتر یدک.",
  },
};

const shopGraphJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://shifteryadak.ir/shop#collection",
      url: "https://shifteryadak.ir/shop",
      name: "فروشگاه و جستجوی پیشرفته قطعات موتورسیکلت | شیفتر یدک",
      description:
        "کاتالوگ کامل قطعات یدکی اصلی، لوازم مصرفی و تجهیزات موتورسیکلت در شیفتر یدک.",
      inLanguage: "fa-IR",
      isPartOf: { "@id": "https://shifteryadak.ir/#website" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://shifteryadak.ir/shop#breadcrumb",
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
      ],
    },
  ],
};

export default function ShopArchivePage() {
  return (
    <main className="shopping-page search-page" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(shopGraphJsonLd) }}
      />
      <ShoppingFlowHeader />
      <Suspense fallback={null}>
        <FindPartsExperience />
      </Suspense>
      <noscript>
        <nav aria-label="دسته‌بندی‌های فروشگاه شیفتر یدک">
          <Link href="/product-category/motorcycle-spare-parts">لوازم یدکی موتورسیکلت</Link>
          <Link href="/product-category/motorcycle-brake-safety">ترمز و ایمنی موتورسیکلت</Link>
          <Link href="/product-category/motorcycle-electrical-system">سیستم برق موتورسیکلت</Link>
          <Link href="/product-category/motorcycle-engine-parts">قطعات موتوری</Link>
          <Link href="/product-category/motorcycle-suspension">سیستم تعلیق و جلوبندی</Link>
          <Link href="/product-category/motorcycle-power-transmission">انتقال قدرت</Link>
          <Link href="/product-category/motorcycle-body-parts">بدنه و تزئینات</Link>
          <Link href="/product-category/motorcycle-helmets">کلاه ایمنی موتورسیکلت</Link>
          <Link href="/product-category/rider-gear">لوازم موتورسوار</Link>
        </nav>
      </noscript>
    </main>
  );
}
