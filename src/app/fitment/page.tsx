// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";
import { VinDecoderClient } from "./vin-decoder-client";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://shifteryadak.ir"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  robots: INDEXABLE_ROBOTS,
  title:
    "بانک اطلاعات هم‌خوانی قطعات موتورسیکلت ایران (Fitment Graph) و رمزگشای شاسی",
  description:
    "اولین دیتاست باز هم‌خوانی و اشتراک فنی قطعات یدکی موتورسیکلت در ایران (هوندا CG125، کلیک 150، پالس NS200، بنلی، آپاچی و کویر) به همراه رمزگشای ۱۷ رقمی شاسی و نقشه انفجاری قطعات.",
  alternates: {
    canonical: "https://shifteryadak.ir/fitment",
    languages: {
      "fa-IR": "https://shifteryadak.ir/fitment",
      "x-default": "https://shifteryadak.ir/fitment",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://shifteryadak.ir/fitment",
    siteName: "شیفتر یدک",
    title: "بانک اطلاعات هم‌خوانی قطعات موتورسیکلت ایران | شیفتر یدک",
    description:
      "دیتاست باز هم‌خوانی و اشتراک فنی قطعات یدکی موتورسیکلت در ایران به همراه رمزگشای شاسی.",
  },
};

const INTERCHANGE_ROWS = [
  {
    code: "FIT-CG125-CLUTCH",
    partName: "صفحه کلاچ ۵ و ۶ برگی هوندا ۱۲۵",
    oemSpec: "قطر بیرونی ۱۱۰ میلی‌متر | ۲۴ دندانه استاندارد کارخانه",
    primaryModel: "هوندا CG125",
    compatibleModels: [
      "کویر ۱۲۵ و ۱۵۰",
      "رهرو ۱۲۵",
      "نامی ۱۲۵",
      "پرواز ۱۲۵",
      "تکتاز ۱۲۵",
      "احسان ۱۲۵",
    ],
    searchQuery: "صفحه کلاچ هوندا 125",
  },
  {
    code: "FIT-CLICK150-BRAKE",
    partName: "لنت ترمز جلو دیسکی اسکوتر کلیک",
    oemSpec: "پایه تک‌پیستون نیسین | ضخامت لنت ۸.۵ میلی‌متر سرامیکی",
    primaryModel: "هوندا کلیک 150i (Vario)",
    compatibleModels: [
      "هوندا واریو 160 (CBS)",
      "کویر S2 150",
      "تکتاز کلیک 150",
      "دینو کلیک 150",
      "کبیر کلیک 150",
    ],
    searchQuery: "لنت ترمز کلیک 150",
  },
  {
    code: "FIT-CLICK150-BELT",
    partName: "تسمه گیربکس CVT فابریک کلیک",
    oemSpec: "کد فنی 23100-K59-A71 | الیاف کولار مقاوم در برابر حرارت",
    primaryModel: "هوندا کلیک 150i",
    compatibleModels: ["کویر S2 150", "واریو 150", "کبیر 150 اتوماتیک"],
    searchQuery: "تسمه کلیک 150",
  },
  {
    code: "FIT-NS200-PLUG",
    partName: "شمع موتور ایریدیوم پایه بلند",
    oemSpec: "کد حرارتی CPR8EA-9 / NGK Iridium | رزوه ۱۰ میلی‌متر",
    primaryModel: "باجاج پالس NS200",
    compatibleModels: [
      "پالس RS200",
      "کاوازاکی روسر 200",
      "بنلی TNT 250 تک‌سیلندر",
      "آپاچی 200 نیوفیس",
    ],
    searchQuery: "شمع پالس NS200",
  },
  {
    code: "FIT-TVS-FILTER",
    partName: "فیلتر روغن کاغذی/فلزی کارتریجی",
    oemSpec: "فیلتراسیون ۲۰ میکرون | اورینگ نسوز ویتون",
    primaryModel: "تی‌وی‌اس آپاچی RTR 180",
    compatibleModels: [
      "آپاچی 160",
      "آپاچی 200",
      "تی‌وی‌اس HLX 150",
      "سوزوکی جیکسر 150",
    ],
    searchQuery: "فیلتر روغن آپاچی",
  },
];

export default function FitmentGraphPage() {
  const datasetJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${SITE_URL}/fitment#dataset`,
        name: "بانک اطلاعات باز هم‌خوانی و اشتراک قطعات موتورسیکلت ایران (Iranian Motorcycle Parts Fitment & Interchange Dataset)",
        description:
          "جدول تطبیق فنی و کدهای OEM قطعات مشترک بین موتورسیکلت‌های بازار ایران شامل هوندا CG125، کلیک 150، باجاج پالس NS200، تی‌وی‌اس آپاچی و بنلی.",
        url: `${SITE_URL}/fitment`,
        license: "https://creativecommons.org/licenses/by/4.0/",
        isAccessibleForFree: true,
        creator: {
          "@id": `${SITE_URL}/#organization`,
        },
        distribution: [
          {
            "@type": "DataDownload",
            encodingFormat: "application/json",
            contentUrl: `${SITE_URL}/api/v1/seo/fitment-graph`,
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
            name: "جدول هم‌خوانی قطعات و شاسی‌یاب",
            item: `${SITE_URL}/fitment`,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd) }}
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
            بانک هم‌خوانی قطعات موتورسیکلت ایران (Fitment Graph)
          </li>
        </ol>
      </nav>

      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
          دیتاست باز مهندسی مکانیک موتورسیکلت ایران (CC-BY 4.0)
        </span>
        <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
          جدول هم‌خوانی فنی قطعات موتورسیکلت (Interchange Graph) و رمزگشای شاسی
        </h1>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
          بسیاری از موتورسیکلت‌های مونتاژ ایران (مانند کویر، رهرو، نامی، تکتاز و
          کبیر) در بخش انجین، سیستم ترمز و انتقال قدرت از قطعات با ابعاد و کد فنی
          مشترک استفاده می‌کنند. در این مرجع مهندسی می‌توانید اشتراک دقیق قطعات و
          تلرانس‌های مکانیکی را بررسی کنید یا با وارد کردن شماره شاسی، قطعه دقیق
          موتور خود را بیابید.
        </p>

        <div className="mt-6">
          <VinDecoderClient />
        </div>
      </header>

      <section
        aria-labelledby="interchange-table-heading"
        className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="interchange-table-heading"
            className="text-lg font-extrabold text-slate-900"
          >
            جدول تطبیق و اشتراک قطعات پرمصرف بازار ایران
          </h2>
          <a
            href="/api/v1/seo/fitment-graph"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
          >
            دریافت خروجی JSON دیتاست (API)
          </a>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-right text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="p-3 font-bold">کد تطبیق</th>
                <th className="p-3 font-bold">نام قطعه و مشخصه فنی OEM</th>
                <th className="p-3 font-bold">مدل مرجع</th>
                <th className="p-3 font-bold">مدل‌های ۱۰۰٪ هم‌خوان (Interchangeable)</th>
                <th className="p-3 font-bold">خرید مستقیم</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {INTERCHANGE_ROWS.map((row) => (
                <tr key={row.code} className="hover:bg-slate-50/80">
                  <td className="p-3 font-mono text-xs font-bold text-blue-700">
                    {row.code}
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-slate-900">{row.partName}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {row.oemSpec}
                    </div>
                  </td>
                  <td className="p-3 font-semibold text-slate-800">
                    {row.primaryModel}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {row.compatibleModels.map((m) => (
                        <span
                          key={m}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/find-parts?q=${encodeURIComponent(row.searchQuery)}`}
                      className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      مشاهده قطعات
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-labelledby="exploded-diagram-heading"
        className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="exploded-diagram-heading"
          className="text-lg font-extrabold text-slate-900"
        >
          نقشه انفجاری تعاملی (Exploded Assembly Map) | سیستم‌های اصلی موتورسیکلت
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          روی هر بخش از نقشه فنی زیر کلیک کنید تا مستقیماً به قطعات یدکی همان
          مجموعه هدایت شوید:
        </p>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-950 p-6">
            <svg
              viewBox="0 0 600 280"
              className="w-full max-w-lg"
              role="img"
              aria-label="نقشه انفجاری بخش‌های فنی موتورسیکلت شامل ترمز جلو، انجین، سیستم برق و انتقال قدرت"
            >
              <rect width="600" height="280" rx="16" fill="#1d2518" />
              {/* Wheels */}
              <circle
                cx="130"
                cy="195"
                r="52"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="6"
              />
              <circle
                cx="470"
                cy="195"
                r="52"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="6"
              />
              {/* Frame & Engine */}
              <path
                d="M130 195 L230 115 L390 115 L470 195 M230 115 L295 195 L390 115"
                stroke="#94a3b8"
                strokeWidth="5"
                fill="none"
              />
              {/* Hotspots */}
              <g>
                <circle cx="130" cy="195" r="18" fill="#ef4444" />
                <text
                  x="130"
                  y="200"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="bold"
                >
                  ۱
                </text>
              </g>
              <g>
                <rect
                  x="255"
                  y="140"
                  width="80"
                  height="65"
                  rx="10"
                  fill="#465a28"
                />
                <text
                  x="295"
                  y="178"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="13"
                  fontWeight="bold"
                >
                  ۲. انجین
                </text>
              </g>
              <g>
                <rect
                  x="335"
                  y="80"
                  width="75"
                  height="34"
                  rx="8"
                  fill="#eab308"
                />
                <text
                  x="372"
                  y="102"
                  textAnchor="middle"
                  fill="#1d2518"
                  fontSize="12"
                  fontWeight="bold"
                >
                  ۳. برق و ECU
                </text>
              </g>
              <g>
                <circle cx="470" cy="195" r="18" fill="#10b981" />
                <text
                  x="470"
                  y="200"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="bold"
                >
                  ۴
                </text>
              </g>
            </svg>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/product-category/motorcycle-brake-safety"
              className="rounded-2xl border border-slate-200 p-4 transition hover:border-red-400 hover:bg-red-50/40"
            >
              <span className="inline-block rounded-md bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">
                بخش ۱ | سیستم ترمز چرخ جلو و عقب
              </span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                لنت دیسکی، لنت کاسه‌ای، دیسک ترمز و پمپ ترمز
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                مشاهده لنت‌های سرامیکی و مسی بدون سوت با ضریب اصطکاک استاندارد.
              </p>
            </Link>

            <Link
              href="/product-category/motorcycle-engine-parts"
              className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-400 hover:bg-blue-50/40"
            >
              <span className="inline-block rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                بخش ۲ | مجموعه انجین و کلاچ
              </span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                سیلندر، پیستون، رینگ، شاتون و دیسک و صفحه کلاچ
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                قطعات اصلی انجین با آلیاژ مقاوم در برابر حرارت و سایش.
              </p>
            </Link>

            <Link
              href="/product-category/motorcycle-electrical-system"
              className="rounded-2xl border border-slate-200 p-4 transition hover:border-amber-400 hover:bg-amber-50/40"
            >
              <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                بخش ۳ | سیستم برق، سنسورها و سوخت‌رسانی
              </span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                شمع، کوئل، ترانزیستور (CDI)، استارت، بوبین و انژکتور
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                قطعات برقی استاندارد با ولتاژ پایدار و مقاومت حرارتی بالا.
              </p>
            </Link>

            <Link
              href="/product-category/motorcycle-suspension"
              className="rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-400 hover:bg-emerald-50/40"
            >
              <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                بخش ۴ | انتقال قدرت و جلوبندی
              </span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">
                زنجیر و خورشیدی، تسمه CVT، کمک‌فنر عقب و کاسه‌نمد
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                ست زنجیر و خورشیدی فولادی عملیات حرارتی‌شده و تسمه‌های کولار.
              </p>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
