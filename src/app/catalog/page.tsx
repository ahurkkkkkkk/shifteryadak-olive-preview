// Author: @mabae / ahura
import ShoppingFlowHeader from "../shopping/flow-header";
import FindPartsExperience from "../search/find-parts-experience";

export const dynamic = "force-dynamic";

type CatalogPageProps = {
  searchParams: Promise<{
    q?: string;
    s?: string;
    sku?: string;
    category?: string;
    brand?: string;
    bikeBrand?: string;
    bikeModel?: string;
    maxPrice?: string;
    inStock?: string;
    sort?: string;
  }>;
};

export const metadata = {
  title: "قطعه‌یاب و کاتالوگ لوازم یدکی | شیفتر یدک",
  description: "جستجوی سریع قطعات و لوازم یدکی موتورسیکلت بر اساس مدل موتور، نام قطعه، کد فنی و تصویر قطعه",
  robots: { index: false, follow: false },
};

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;

  return (
    <main className="shopping-page catalog-page" dir="rtl">
      <ShoppingFlowHeader />
      <FindPartsExperience
        initialQuery={params.q ?? params.s ?? ""}
        initialSku={params.sku ?? ""}
        initialCategory={params.category ?? ""}
        initialBrand={params.bikeBrand ?? params.brand ?? "all"}
        initialModel={params.bikeModel ?? "all"}
        initialMaxPrice={params.maxPrice ?? ""}
        initialInStock={params.inStock === "1"}
        initialSort={params.sort ?? "rel"}
      />
    </main>
  );
}
