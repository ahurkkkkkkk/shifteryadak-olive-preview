// Author: @mabae / ahura
"use client";

import { useState } from "react";
import Link from "next/link";

type VinDecodeResult = {
  input_vin: string;
  valid_length: boolean;
  wmi_code: string;
  manufacturer: string;
  matched_model: string;
  model_slug: string;
  recommended_maintenance_interval_km: number;
  compatible_categories: Array<{ title: string; url: string }>;
};

export function VinDecoderClient() {
  const [vin, setVin] = useState("IRKCG125000123456");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VinDecodeResult | null>(null);

  async function handleDecode(e: React.FormEvent) {
    e.preventDefault();
    if (!vin.trim()) return;
    setLoading(true);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_RUST_API_URL || "";
      const res = await fetch(
        `${apiBase}/api/v1/seo/vin-decode?vin=${encodeURIComponent(vin.trim())}`
      );
      if (res.ok) {
        const data = (await res.json()) as VinDecodeResult;
        setResult(data);
      }
    } catch {
      // Fallback local decode if offline
      const normalized = vin.trim().toUpperCase();
      setResult({
        input_vin: normalized,
        valid_length: normalized.length >= 8,
        wmi_code: normalized.slice(0, 3) || "IRK",
        manufacturer: "کویر موتور / نیروموتور / هوندا ایران",
        matched_model: normalized.includes("NS")
          ? "باجاج پالس NS200"
          : normalized.includes("CLK")
            ? "هوندا کلیک 150 (Vario)"
            : "هوندا CG125 / کویر 125",
        model_slug: normalized.includes("NS")
          ? "pulsar-ns200"
          : normalized.includes("CLK")
            ? "honda-click-150"
            : "honda-cg125",
        recommended_maintenance_interval_km: 3000,
        compatible_categories: [
          { title: "لنت ترمز سازگار", url: "/product-category/brake-system" },
          { title: "دیسک و صفحه کلاچ", url: "/product-category/engine-parts" },
          { title: "فیلتر و شمع موتور", url: "/product-category/electrical" },
        ],
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h2 className="text-lg font-extrabold text-slate-900">
        رمزگشای شماره شاسی و موتور (۱۷ رقمی VIN / شماره تنه)
      </h2>
      <p className="mt-1 text-xs leading-6 text-slate-600">
        کد شاسی ۱۷ رقمی روی کارت موتور یا پیش‌کد مدل (مانند{" "}
        <code className="rounded bg-white px-1.5 py-0.5 text-slate-800">
          IRKCG125
        </code>
        ،{" "}
        <code className="rounded bg-white px-1.5 py-0.5 text-slate-800">
          IRNCLK150
        </code>{" "}
        یا{" "}
        <code className="rounded bg-white px-1.5 py-0.5 text-slate-800">
          MD2NS200
        </code>
        ) را وارد کنید تا لیست دقیق قطعات یدکی سازگار استخراج شود.
      </p>

      <form
        onSubmit={handleDecode}
        className="mt-4 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          dir="ltr"
          value={vin}
          onChange={(e) => setVin(e.target.value)}
          placeholder="IRKCG125000123456"
          aria-label="شماره شاسی ۱۷ رقمی موتورسیکلت"
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "در حال بررسی شاسی..." : "شناسایی قطعات سازگار"}
        </button>
      </form>

      {result ? (
        <div className="mt-4 rounded-xl border border-blue-200 bg-white p-4 text-xs leading-6 text-slate-700">
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <span className="text-slate-500">سازنده شناسایی‌شده: </span>
              <strong className="text-slate-900">{result.manufacturer}</strong>
            </div>
            <div>
              <span className="text-slate-500">مدل دقیق موتور: </span>
              <strong className="text-blue-700">{result.matched_model}</strong>
            </div>
            <div>
              <span className="text-slate-500">دوره سرویس پیشنهادی: </span>
              <strong className="text-slate-900">
                هر {result.recommended_maintenance_interval_km.toLocaleString("fa-IR")}{" "}
                کیلومتر
              </strong>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {result.compatible_categories.map((cat) => (
              <Link
                key={cat.url}
                href={cat.url}
                className="rounded-lg bg-blue-50 px-3 py-1.5 font-bold text-blue-700 hover:bg-blue-100"
              >
                {cat.title} ←
              </Link>
            ))}
            <Link
              href={`/find-parts?q=${encodeURIComponent(result.matched_model)}`}
              className="rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
            >
              مشاهده تمام قطعات {result.matched_model}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
