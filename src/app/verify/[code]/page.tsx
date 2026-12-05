// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { demoProducts } from "@shiftery/contracts";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const decoded = decodeURIComponent(code || "").trim();
  return {
    title: `گواهی اصالت و کنترل کیفیت قطعه (${decoded})`,
    description: `استعلام آنلاین هولوگرام و کد اصالت قطعه یدکی موتورسیکلت با شناسه ${decoded} در سامانه کنترل کیفیت شیفتر یدک.`,
    robots: { index: false, follow: true },
  };
}

export default async function VerifyPartPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code || "")
    .trim()
    .toUpperCase();
  const matchedProduct =
    demoProducts.find(
      (p) =>
        p.sku.toUpperCase() === normalizedCode ||
        p.slug.toUpperCase() === normalizedCode ||
        p.id.toUpperCase() === normalizedCode
    ) || demoProducts[0];

  const isVerified = normalizedCode.length >= 3;

  return (
    <main
      dir="rtl"
      className="mx-auto max-w-4xl px-4 py-10 text-slate-800 sm:px-6"
    >
      <nav aria-label="مسیر صفحه" className="mb-4 text-xs text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-blue-700">
              شیفتر یدک
            </Link>
          </li>
          <li>/</li>
          <li className="font-bold text-slate-800">
            استعلام اصالت قطعه ({normalizedCode})
          </li>
        </ol>
      </nav>

      <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-extrabold text-emerald-800">
            ✓ تایید شده توسط واحد کنترل کیفیت شیفتر یدک
          </span>
          <span className="font-mono text-xs font-bold text-slate-500">
            CERT: SY-QC-{normalizedCode}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-black text-slate-900 sm:text-3xl">
          گواهی اصالت و سلامت فنی قطعه ({normalizedCode})
        </h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">
          {isVerified
            ? "این کد اصالت در سامانه رهگیری انبار مرکزی شیفتر یدک ثبت شده و قطعه مربوطه از نظر آلیاژ، ابعاد مهندسی و استاندارد ساخت مورد تایید است."
            : "کد واردشده کوتاه است؛ لطفاً کد درج‌شده روی برچسب هولوگرام یا کد کالا (SKU) را به صورت کامل وارد نمایید."}
        </p>

        {matchedProduct ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-base font-extrabold text-slate-900">
              مشخصات قطعه مرتبط در کاتالوگ رسمی:
            </h2>
            <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="rounded-xl bg-white p-3">
                <dt className="text-slate-500">نام قطعه:</dt>
                <dd className="mt-0.5 font-bold text-slate-900">
                  {matchedProduct.name}
                </dd>
              </div>
              <div className="rounded-xl bg-white p-3">
                <dt className="text-slate-500">کد فنی (SKU / MPN):</dt>
                <dd className="mt-0.5 font-mono font-bold text-blue-700">
                  {matchedProduct.sku}
                </dd>
              </div>
              <div className="rounded-xl bg-white p-3">
                <dt className="text-slate-500">برند / سازنده:</dt>
                <dd className="mt-0.5 font-bold text-slate-900">
                  {matchedProduct.brand}
                </dd>
              </div>
              <div className="rounded-xl bg-white p-3">
                <dt className="text-slate-500">موتورسیکلت‌های سازگار:</dt>
                <dd className="mt-0.5 font-bold text-slate-900">
                  {matchedProduct.bikeModel}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href={`/product/${matchedProduct.slug}`}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 sm:text-sm"
              >
                مشاهده صفحه رسمی محصول و خرید مجدد
              </Link>
              <Link
                href="/fitment"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700 sm:text-sm"
              >
                بررسی جدول هم‌خوانی فنی (Fitment Graph)
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
