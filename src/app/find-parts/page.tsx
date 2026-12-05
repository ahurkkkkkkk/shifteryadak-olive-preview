// Author: @mabae / ahura
import type { Metadata } from "next";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";
import ShoppingFlowHeader from "../shopping/flow-header";
import FindPartsExperience from "../search/find-parts-experience";

export const dynamic = "force-dynamic";

type FindPartsPageProps = {
  searchParams: Promise<{
    q?: string;
    s?: string;
    sku?: string;
    category?: string;
    brand?: string;
    mfr?: string;
    model?: string;
    maxPrice?: string;
    inStock?: string;
    sort?: string;
  }>;
};

export async function generateMetadata({
  searchParams,
}: FindPartsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const hasQueryParams = Boolean(
    params.q ||
      params.s ||
      params.sku ||
      params.category ||
      params.brand ||
      params.mfr ||
      params.model ||
      params.maxPrice ||
      params.inStock ||
      params.sort,
  );

  return {
    title: "قطعه‌یاب هوشمند موتورسیکلت | جستجو با عکس، کد فنی و مدل موتور",
    description:
      "قطعه‌یاب هوشمند و تصویری شیفتر یدک؛ پیدا کردن سریع قطعه موتورسیکلت با آپلود عکس قطعه، کد فنی (OEM SKU)، مدل موتور و تصحیح خودکار غلط املایی و فینگلیش.",
    alternates: {
      canonical: "https://shifteryadak.ir/find-parts",
    },
    robots: hasQueryParams
      ? { index: false, follow: true }
      : INDEXABLE_ROBOTS,
    openGraph: {
      title: "قطعه‌یاب هوشمند و جستجوی تصویری موتورسیکلت | شیفتر یدک",
      description:
        "قطعه رو پیدا کردی اما اسمش رو نمی‌دونی؟ با آپلود عکس قطعه، کد فنی یا مدل موتورسیکلت در شیفتر یدک، قطعه دقیق و سازگار رو پیدا کن.",
      url: "https://shifteryadak.ir/find-parts",
      type: "website",
      locale: "fa_IR",
      siteName: "شیفتر یدک",
    },
  };
}

const findPartsJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": "https://shifteryadak.ir/find-parts#app",
      name: "قطعه‌یاب هوشمند و تصویری شیفتر یدک",
      url: "https://shifteryadak.ir/find-parts",
      applicationCategory: "ShoppingApplication",
      operatingSystem: "All",
      inLanguage: "fa-IR",
      description:
        "سامانه هوشمند جستجوی قطعات موتورسیکلت با تصویر، کد فنی OEM، تصحیح خودکار غلط املایی و فیلتر مدل موتور.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "IRR",
      },
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://shifteryadak.ir/find-parts#breadcrumb",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "خانه",
          item: "https://shifteryadak.ir/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "قطعه‌یاب هوشمند و جستجوی تصویری",
          item: "https://shifteryadak.ir/find-parts",
        },
      ],
    },
  ],
};

export default async function FindPartsPage({ searchParams }: FindPartsPageProps) {
  const params = await searchParams;

  return (
    <main className="shopping-page search-page" dir="rtl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(findPartsJsonLd) }}
      />
      <ShoppingFlowHeader />
      <FindPartsExperience
        initialQuery={params.q ?? params.s ?? ""}
        initialSku={params.sku ?? ""}
        initialCategory={params.category ?? ""}
        initialBrand={params.mfr ?? params.brand ?? "all"}
        initialModel={params.model ?? "all"}
        initialMaxPrice={params.maxPrice ?? ""}
        initialInStock={params.inStock === "1"}
        initialSort={params.sort ?? "rel"}
      />
    </main>
  );
}
