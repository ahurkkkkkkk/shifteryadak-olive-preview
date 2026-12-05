// Author: @mabae / ahura
import ShoppingFlowHeader from "../shopping/flow-header";
import FindPartsExperience from "./find-parts-experience";

export const dynamic = "force-dynamic";

type SearchPageProps = {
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

export const metadata = {
  title: "قطعه‌یاب هوشمند و جستجوی قطعات",
  description: "جستجوی هوشمند قطعات موتورسیکلت با نام قطعه، کد فنی، مدل موتور و تطبیق تصویری",
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;

  return (
    <main className="shopping-page search-page" dir="rtl">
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
