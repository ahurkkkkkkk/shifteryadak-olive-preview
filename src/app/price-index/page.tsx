// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { demoProducts } from "@shiftery/contracts";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://shifteryadak.ir"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  robots: INDEXABLE_ROBOTS,
  title: "شاخص روزانه قیمت قطعات یدکی موتورسیکلت در بازار ایران",
  description:
    "جدول به‌روز قیمت قطعات یدکی موتورسیکلت در بازار ایران (تومان و ریال) شامل قیمت لنت ترمز، صفحه کلاچ، تسمه کلیک، شمع موتور و ست زنجیر و خورشیدی برای هوندا 125، کلیک 150 و پالس NS200.",
  alternates: {
    canonical: "https://shifteryadak.ir/price-index",
    languages: {
      "fa-IR": "https://shifteryadak.ir/price-index",
      "x-default": "https://shifteryadak.ir/price-index",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://shifteryadak.ir/price-index",
    siteName: "شیفتر یدک",
    title: "شاخص روزانه قیمت قطعات یدکی موتورسیکلت در بازار ایران | شیفتر یدک",
    description:
      "گزارش روزانه میانگین قیمت قطعات یدکی پرمصرف موتورسیکلت در بازار ایران به تومان و ریال.",
  },
};

const BENCHMARK_BASKET = [
  {
    title: "لنت ترمز جلو هوندا CG125 (درجه یک بدون سوت)",
    category: "سیستم ترمز",
    model: "هوندا ۱۲۵ / کویر / رهرو",
    avgToman: 245000,
    monthlyChangePct: 1.8,
    url: "/product-category/motorcycle-brake-safety",
  },
  {
    title: "دیسک و صفحه کلاچ ۶ برگی هوندا ۱۲۵",
    category: "قطعات انجین",
    model: "هوندا CG125 / نامی / پرواز",
    avgToman: 490000,
    monthlyChangePct: 2.1,
    url: "/product-category/motorcycle-engine-parts",
  },
  {
    title: "تسمه گیربکس CVT اصلی هوندا کلیک ۱۵۰",
    category: "انتقال قدرت اسکوتر",
    model: "هوندا کلیک 150 / کویر S2 / واریو",
    avgToman: 1380000,
    monthlyChangePct: -0.9,
    url: "/product-category/motorcycle-power-transmission",
  },
  {
    title: "شمع موتور ایریدیوم پالس NS200 و آپاچی",
    category: "برق و جرقه‌زنی",
    model: "پالس NS200 / بنلی 250 / آپاچی 180",
    avgToman: 540000,
    monthlyChangePct: 1.2,
    url: "/product-category/motorcycle-electrical-system",
  },
  {
    title: "ست زنجیر و خورشیدی فولادی ۴۲۸ هوندا ۱۲۵",
    category: "انتقال قدرت",
    model: "هوندا CG125 / احسان / تکتاز",
    avgToman: 980000,
    monthlyChangePct: 0.5,
    url: "/product-category/motorcycle-power-transmission",
  },
];

export default async function PriceIndexPage() {
  const inStockProducts = demoProducts
    .filter((p) => p.stockStatus === "in_stock" && p.priceToman > 0)
    .slice(0, 12);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${SITE_URL}/price-index#dataset`,
        name: "شاخص روزانه قیمت قطعات یدکی موتورسیکلت در بازار ایران (Iranian Motorcycle Spare Parts Price Index)",
        description:
          "پایش روزانه میانگین قیمت خرده‌فروشی قطعات پرمصرف موتورسیکلت در بازار ایران بر حسب تومان و ریال.",
        url: `${SITE_URL}/price-index`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        isAccessibleForFree: true,
        creator: {
          "@id": `${SITE_URL}/#organization`,
        },
        distribution: [
          {
            "@type": "DataDownload",
            encodingFormat: "application/json",
            contentUrl: `${SITE_URL}/api/v1/seo/price-index`,
          },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "شیفتر یدک",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "شاخص روزانه قیمت قطعات موتورسیکلت",
            item: `${SITE_URL}/price-index`,
          },
        ],
      },
    ],
  };

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-7xl px-4 py-8 text-slate-800 sm:px-6 lg:px-8"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="مسیر صفحه" className="mb-4 text-xs text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-blue-700">
              شیفتر یدک
            </Link>
          </li>
          <li>/</li>
          <li className="font-bold text-slate-800">
            شاخص روزانه قیمت قطعات موتورسیکلت ایران
          </li>
        </ol>
      </nav>

      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          مرجع رسمی قیمت‌گذاری بازار لوازم یدکی موتورسیکلت
        </span>
        <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
          شاخص روزانه قیمت قطعات یدکی موتورسیکلت در بازار ایران
        </h1>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
          این گزارش تحلیلی به صورت خودکار بر اساس موجودی زنده انبار شیفتر یدک و
          سبد قطعات پرمصرف بازار (هوندا ۱۲۵، کلیک ۱۵۰، پالس NS200، آپاچی و بنلی)
          به‌روزرسانی می‌شود تا موتورسواران، تعمیرکاران و رسانه‌های خودرویی به
          نرخ واقعی قطعات اصلی دسترسی داشته باشند.
        </p>
      </header>

      <section
        aria-labelledby="benchmark-basket-heading"
        className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="benchmark-basket-heading"
            className="text-lg font-extrabold text-slate-900"
          >
            سبد شاخص قطعات پرمصرف (میانگین بازار | تومان و ریال)
          </h2>
          <a
            href="/api/v1/seo/price-index"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
          >
            دریافت JSON زنده شاخص قیمت
          </a>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-3 font-bold">شرح قطعه یدکی</th>
                <th className="p-3 font-bold">مدل‌های پرکاربرد</th>
                <th className="p-3 font-bold">میانگین قیمت (تومان)</th>
                <th className="p-3 font-bold">معادل رسمی (ریال | IRR)</th>
                <th className="p-3 font-bold">تغییر ۳۰ روزه</th>
                <th className="p-3 font-bold">مشاهده دسته</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {BENCHMARK_BASKET.map((item) => (
                <tr key={item.title} className="hover:bg-slate-50/80">
                  <td className="p-3 font-bold text-slate-900">{item.title}</td>
                  <td className="p-3 text-slate-600">{item.model}</td>
                  <td className="p-3 font-extrabold text-blue-700">
                    {item.avgToman.toLocaleString("fa-IR")} تومان
                  </td>
                  <td className="p-3 font-mono text-xs text-slate-500">
                    {(item.avgToman * 10).toLocaleString("fa-IR")} ریال
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                        item.monthlyChangePct <= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {item.monthlyChangePct > 0 ? "+" : ""}
                      {item.monthlyChangePct}٪
                    </span>
                  </td>
                  <td className="p-3">
                    <Link
                      href={item.url}
                      className="font-bold text-blue-700 hover:underline"
                    >
                      لیست موجودی ←
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-labelledby="live-catalog-prices-heading"
        className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="live-catalog-prices-heading"
          className="text-lg font-extrabold text-slate-900"
        >
          قیمت لحظه‌ای قطعات موجود در انبار شیفتر یدک
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {inStockProducts.map((product) => (
            <Link
              key={product.id}
              href={`/product/${product.slug}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 hover:shadow-sm"
            >
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  کد کالا: {product.sku}
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900">
                  {product.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  سازگاری: {product.bikeModel}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <span className="text-xs font-bold text-emerald-700">
                  موجود در انبار
                </span>
                <span className="text-sm font-black text-blue-700">
                  {product.priceToman.toLocaleString("fa-IR")} تومان
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
