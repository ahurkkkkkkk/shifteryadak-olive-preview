// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://shifteryadak.ir"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  robots: INDEXABLE_ROBOTS,
  title:
    "عیب‌یاب آنلاین موتورسیکلت («موتورم چشه؟») | تشخیص صدای موتور، لرزش و قطعه معیوب",
  description:
    "راهنمای عیب‌یابی تخصصی موتورسیکلت بر اساس علائم فنی: علت گاز هرز خوردن، سوت کشیدن ترمز، لرزش اسکوتر کلیک هنگام حرکت، ریپ زدن دور بالا و روشن نشدن موتور به همراه معرفی قطعه یدکی مورد نیاز.",
  alternates: {
    canonical: "https://shifteryadak.ir/diagnose",
    languages: {
      "fa-IR": "https://shifteryadak.ir/diagnose",
      "x-default": "https://shifteryadak.ir/diagnose",
    },
  },
  openGraph: {
    type: "article",
    locale: "fa_IR",
    url: "https://shifteryadak.ir/diagnose",
    siteName: "شیفتر یدک",
    title: "عیب‌یاب آنلاین موتورسیکلت («موتورم چشه؟») | شیفتر یدک",
    description:
      "تشخیص علت خرابی‌های رایج موتورسیکلت بر اساس صدا و علائم فنی به همراه معرفی قطعه یدکی جایگزین.",
  },
};

const SYMPTOM_CASES = [
  {
    id: "SYM-BRAKE-SQUEAL",
    symptom: "سوت کشیدن، صدای سایش فلز یا ضعیف شدن ترمز جلو و عقب",
    urgency: "فوری | ایمنی ترمز",
    rootCause:
      "تمام شدن گوشت لنت ترمز، شیشه‌ای شدن سطح لنت بر اثر حرارت بالا یا خط افتادن روی دیسک ترمز.",
    inspectionStep:
      "ضخامت لنت را از کنار کالیپر بررسی کنید؛ اگر کمتر از ۲ میلی‌متر است یا شیار نشانگر سایش محو شده، لنت باید فوراً تعویض شود.",
    recommendedPart: "لنت ترمز دیسکی یا کاسه‌ای سرامیکی بدون سوت",
    categoryUrl: "/product-category/motorcycle-brake-safety",
    searchUrl: "/find-parts?q=%D9%84%D9%86%D8%AA+%D8%AA%D8%B1%D9%85%D8%B2",
  },
  {
    id: "SYM-CLUTCH-SLIP",
    symptom: "گاز هرز خوردن موتور، افت شتاب در سربالایی و بوی سوختگی",
    urgency: "بالا | آسیب به انجین",
    rootCause:
      "سوختن یا تمام شدن صفحات کلاچ، ضعیف شدن فنرهای چهارشاخ کلاچ یا رگلاژ نبودن سیم کلاچ.",
    inspectionStep:
      "اگر با بالا رفتن دور موتور سرعت متناسب افزایش نمی‌یابد و کلاچ در انتهای خلاصی درگیر می‌شود، دیسک و صفحه کلاچ نیاز به تعویض دارد.",
    recommendedPart: "ست کامل دیسک و صفحه کلاچ ۵ یا ۶ برگی اصلی",
    categoryUrl: "/product-category/motorcycle-engine-parts",
    searchUrl: "/find-parts?q=%D8%B5%D9%81%D8%AD%D9%87+%DA%A9%D9%84%D8%A7%DA%86",
  },
  {
    id: "SYM-CVT-SHUDDER",
    symptom: "لرزش شدید اسکوتر (کلیک 150 / واریو) در شروع حرکت و صدای تق‌تق",
    urgency: "متوسط | انتقال قدرت CVT",
    rootCause:
      "پوسیدگی و کش آمدن تسمه تایم/گیربکس CVT، پله کردن ساچمه‌های کلاچ (فولی) یا کثیفی کاسه کلاچ عقب.",
    inspectionStep:
      "پوسته گیربکس CVT را باز کرده و عرض تسمه و ترک‌های دندانه داخلی را چک کنید. در صورت وجود ترک یا گرد سیاه زیاد، تسمه را تعویض نمایید.",
    recommendedPart: "تسمه گیربکس CVT فابریک کولار و ساچمه کلاچ",
    categoryUrl: "/product-category/motorcycle-power-transmission",
    searchUrl: "/find-parts?q=%D8%AA%D8%B3%D9%85%D9%87+%DA%A9%D9%84%DB%8C%DA%A9",
  },
  {
    id: "SYM-MISFIRE-START",
    symptom: "بد روشن شدن موتور در هوای سرد، ریپ زدن و افزایش مصرف سوخت",
    urgency: "متوسط | سیستم برق و احتراق",
    rootCause:
      "خرابی یا دوده گرفتن شمع موتور، افت ولتاژ کوئل/وایر شمع یا کثیفی انژکتور و فیلتر هوا.",
    inspectionStep:
      "شمع موتور را باز کنید؛ اگر الکترود مرکزی خورده شده یا چینی شمع ترک دارد، با شمع استاندارد یا ایریدیوم هم‌کد تعویض کنید.",
    recommendedPart: "شمع موتور استاندارد یا ایریدیوم و کوئل برق",
    categoryUrl: "/product-category/motorcycle-electrical-system",
    searchUrl: "/find-parts?q=%D8%B4%D9%85%D8%B9+%D9%85%D9%88%D8%AA%D9%88%D8%B1",
  },
  {
    id: "SYM-CHAIN-NOISE",
    symptom: "صدای تق‌تق زنجیر هنگام گاز دادن و خلاصی بیش از حد چرخ عقب",
    urgency: "بالا | خطر قفل شدن چرخ",
    rootCause:
      "کش آمدن نامتقارن زنجیر چرخ و تیز شدن دندانه‌های خورشیدی جلو و عقب.",
    inspectionStep:
      "اگر رگلاژ زنجیر به انتهای شاسی رسیده یا دندانه‌های خورشیدی حالت کوسه‌ای پیدا کرده‌اند، کل ست زنجیر و خورشیدی باید همزمان تعویض شود.",
    recommendedPart: "ست کامل زنجیر و خورشیدی فولادی عملیات حرارتی‌شده",
    categoryUrl: "/product-category/motorcycle-power-transmission",
    searchUrl: "/find-parts?q=%D8%B2%D9%86%D8%AC%DB%8C%D8%B1",
  },
];

export default function DiagnosePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${SITE_URL}/diagnose#article`,
        headline:
          "عیب‌یاب تخصصی موتورسیکلت بر اساس علائم فنی، صدا و لرزش («موتورم چشه؟»)",
        description:
          "جدول تشخیص علت خرابی‌های رایج موتورسیکلت‌های هوندا ۱۲۵، کلیک ۱۵۰، پالس NS200 و آپاچی به همراه معرفی قطعه یدکی جایگزین.",
        inLanguage: "fa-IR",
        datePublished: "2025-05-10T08:00:00+03:30",
        dateModified: "2026-11-01T10:00:00+03:30",
        image: `${SITE_URL}/opengraph-image`,
        author: {
          "@type": "Person",
          name: "استاد محمدحسین رضایی",
          jobTitle: "تکنسین ارشد عیب‌یابی انجین و سیستم برق موتورسیکلت",
        },
        reviewedBy: {
          "@type": "Person",
          name: "مهندس رضا کریمی",
          jobTitle: "کارشناس ارشد کنترل کیفیت قطعات یدکی شیفتر یدک",
        },
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        mainEntityOfPage: `${SITE_URL}/diagnose`,
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/diagnose#faq`,
        mainEntity: SYMPTOM_CASES.map((item) => ({
          "@type": "Question",
          name: `علت ${item.symptom} در موتورسیکلت چیست؟`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `${item.rootCause} روش بررسی: ${item.inspectionStep} قطعه پیشنهادی: ${item.recommendedPart}.`,
          },
        })),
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
            name: "عیب‌یاب مکانیکی موتورسیکلت",
            item: `${SITE_URL}/diagnose`,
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
            عیب‌یاب مکانیکی موتورسیکلت («موتورم چشه؟»)
          </li>
        </ol>
      </nav>

      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          سیستم هوشمند تشخیص عیب فنی موتورسیکلت
        </span>
        <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
          عیب‌یاب مکانیکی «موتورم چشه؟» | از علائم خرابی تا قطعه یدکی دقیق
        </h1>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
          اگر موتورسیکلت شما صدای غیرعادی می‌دهد، هنگام حرکت می‌لرزد، گاز هرز
          می‌خورد یا به سختی روشن می‌شود، در جدول مهندسی زیر علائم را بررسی کنید
          تا علت دقیق خرابی، نحوه تست قطعه و لینک خرید قطعه اورجینال را مشاهده
          نمایید.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>
            نویسنده فنی:{" "}
            <strong className="text-slate-800">
              استاد محمدحسین رضایی (تکنسین ارشد تعمیرگاه مرکزی)
            </strong>
          </span>
          <span>•</span>
          <span>
            بازبینی مهندسی:{" "}
            <strong className="text-slate-800">
              مهندس رضا کریمی (کنترل کیفیت قطعات شیفتر یدک)
            </strong>
          </span>
        </div>
      </header>

      <section
        aria-labelledby="symptom-cards-heading"
        className="mt-8 space-y-4"
      >
        <h2
          id="symptom-cards-heading"
          className="text-lg font-extrabold text-slate-900"
        >
          شایع‌ترین علائم خرابی موتورسیکلت و قطعه یدکی مرتبط
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {SYMPTOM_CASES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-400">
                    {item.id}
                  </span>
                  <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
                    اولویت: {item.urgency}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900">
                  علت {item.symptom} چیست؟
                </h3>
                <p className="mt-2 text-xs leading-6 text-slate-600">
                  <strong className="text-slate-800">ریشه فنی خرابی: </strong>
                  {item.rootCause}
                </p>
                <p className="mt-2 text-xs leading-6 text-slate-600">
                  <strong className="text-slate-800">روش تست مکانیک: </strong>
                  {item.inspectionStep}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-blue-800">
                  قطعه پیشنهادی: {item.recommendedPart}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={item.searchUrl}
                    className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    مشاهده و خرید قطعه جایگزین
                  </Link>
                  <Link
                    href={item.categoryUrl}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
                  >
                    ورود به دسته‌بندی تخصصی
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
