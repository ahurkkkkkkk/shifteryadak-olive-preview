// Author: @mabae / ahura
import type { Metadata } from "next";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";

export const metadata: Metadata = {
  title: "پیگیری وضعیت سفارش و مرسوله پستی",
  description:
    "استعلام آنلاین وضعیت آماده‌سازی، ارسال و کد رهگیری پستی سفارش‌های فروشگاه اینترنتی لوازم یدکی موتورسیکلت شیفتر یدک.",
  alternates: {
    canonical: "https://shifteryadak.ir/order-tracking",
    languages: {
      "fa-IR": "https://shifteryadak.ir/order-tracking",
      "x-default": "https://shifteryadak.ir/order-tracking",
    },
  },
  robots: INDEXABLE_ROBOTS,
};

export default function OrderTrackingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
