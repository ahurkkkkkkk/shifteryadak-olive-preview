// Author: @mabae / ahura
import type { Metadata } from "next";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";

export const metadata: Metadata = {
  title: "مقایسه فنی قطعات یدکی موتورسیکلت",
  description:
    "مقایسه هم‌زمان مشخصات فنی، کشور سازنده، کد فنی (OEM SKU) و قیمت قطعات یدکی و تجهیزات موتورسیکلت در فروشگاه شیفتر یدک.",
  alternates: {
    canonical: "https://shifteryadak.ir/compare",
    languages: {
      "fa-IR": "https://shifteryadak.ir/compare",
      "x-default": "https://shifteryadak.ir/compare",
    },
  },
  robots: INDEXABLE_ROBOTS,
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
