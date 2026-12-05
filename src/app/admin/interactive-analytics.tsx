// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import { AdminIcon } from "./icons";

const API_BASE =
  process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

export interface AnalyticsDailyPoint {
  date: string;
  label: string;
  revenueToman: number;
  netProfitToman: number;
  ordersCount: number;
  paidOrdersCount: number;
  avgOrderValueToman: number;
  sampleOrderIds?: string[];
}

export interface AnalyticsPayload {
  ok: boolean;
  range: string;
  kpis: {
    totalRevenueToman: number;
    totalNetProfitToman: number;
    totalOrdersInRange: number;
    successfulOrdersInRange: number;
    avgOrderValueToman: number;
    completionRatePercent: number;
    totalAllTimeOrders: number;
    totalRegisteredCustomers: number;
    totalCatalogProducts: number;
    inStockProducts: number;
    outOfStockProducts: number;
    discountedProducts: number;
  };
  series: AnalyticsDailyPoint[];
  statusBreakdown: { status: string; count: number; revenueToman: number }[];
  gatewayBreakdown: { gateway: string; count: number; revenueToman: number }[];
  cityBreakdown: { city: string; count: number; revenueToman: number }[];
  topProducts: {
    productId: string;
    name: string;
    sku: string;
    quantitySold: number;
    revenueToman: number;
  }[];
}

type RangeKey = "7d" | "30d" | "90d" | "1y" | "all";
type MetricKey = "revenueToman" | "netProfitToman" | "ordersCount";
type ChartType = "area" | "bar";

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "۷ روز اخیر" },
  { key: "30d", label: "۳۰ روز اخیر" },
  { key: "90d", label: "۹۰ روز اخیر" },
  { key: "1y", label: "۱ سال اخیر" },
  { key: "all", label: "کل سوابق" },
];

const METRIC_OPTIONS: { key: MetricKey; label: string; color: string }[] = [
  { key: "revenueToman", label: "مبلغ فروش (تومان)", color: "#2563eb" },
  { key: "netProfitToman", label: "سود خالص تخمینی (تومان)", color: "#059669" },
  { key: "ordersCount", label: "تعداد سفارش", color: "#7c3aed" },
];

export function InteractiveAnalyticsStudio({
  compact = false,
  initialRange = "30d",
}: {
  compact?: boolean;
  initialRange?: RangeKey;
}) {
  const [range, setRange] = useState<RangeKey>(initialRange);
  const [metric, setMetric] = useState<MetricKey>("revenueToman");
  const [chartType, setChartType] = useState<ChartType>("area");
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const loadAnalytics = useCallback(async (selectedRange: RangeKey) => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/analytics?range=${encodeURIComponent(selectedRange)}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const json = (await res.json()) as AnalyticsPayload;
        setData(json);
        if (json.series && json.series.length > 0) {
          setActiveIdx(json.series.length - 1);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(range);
  }, [range, loadAnalytics]);

  const series = useMemo(() => data?.series ?? [], [data]);
  const activeOption =
    METRIC_OPTIONS.find((m) => m.key === metric) ?? METRIC_OPTIONS[0]!;

  const maxValue = useMemo(() => {
    if (series.length === 0) return 1;
    const vals = series.map((pt) => Number(pt[metric] || 0));
    return Math.max(...vals, 1);
  }, [series, metric]);

  const activePoint = useMemo(() => {
    if (series.length === 0) return null;
    if (activeIdx !== null && series[activeIdx]) {
      return series[activeIdx];
    }
    return series[series.length - 1] ?? null;
  }, [series, activeIdx]);

  // Build SVG coordinates (width 720, height 205)
  const svgPoints = useMemo(() => {
    const W = 720;
    const H = 190;
    const padX = 24;
    const padY = 20;
    const usableW = W - padX * 2;
    const usableH = H - padY * 2;
    if (series.length === 0) return [];
    return series.map((pt, i) => {
      const val = Number(pt[metric] || 0);
      const ratioX = series.length === 1 ? 0.5 : i / (series.length - 1);
      const ratioY = maxValue > 0 ? val / maxValue : 0;
      const x = padX + ratioX * usableW;
      const y = padY + usableH - ratioY * usableH;
      return { x, y, pt, idx: i, val };
    });
  }, [series, metric, maxValue]);

  const polylineStr = useMemo(
    () => svgPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
    [svgPoints],
  );

  const areaPolygonStr = useMemo(() => {
    if (svgPoints.length === 0) return "";
    const first = svgPoints[0]!;
    const last = svgPoints[svgPoints.length - 1]!;
    return `${first.x.toFixed(1)},178 ${polylineStr} ${last.x.toFixed(1)},178`;
  }, [svgPoints, polylineStr]);

  return (
    <div className="admin-stack">
      <section className="admin-card">
        <header
          className="admin-card-head"
          style={{ flexWrap: "wrap", gap: "10px" }}
        >
          <div>
            <h2>
              تحلیل تعاملی فروش، سود خالص و سفارش‌های واقعی شیفتر (
              {RANGE_OPTIONS.find((r) => r.key === range)?.label})
            </h2>
            <p>
              محاسبه زنده از سفارش‌های واقعی ثبت‌شده در سیستم | روی نقاط نمودار
              حرکت کنید یا کلیک نمایید تا جزئیات دقیق همان تاریخ نمایش داده شود
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            <div className="admin-pill-tabs" role="tablist" aria-label="بازه زمانی">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className="admin-pill-tab"
                  data-active={range === opt.key}
                  onClick={() => setRange(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="admin-card-body">
          {/* Metric & Chart Mode Switcher */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "14px",
            }}
          >
            <div className="admin-pill-tabs" role="tablist" aria-label="شاخص نمودار">
              {METRIC_OPTIONS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  className="admin-pill-tab"
                  data-active={metric === m.key}
                  onClick={() => setMetric(m.key)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="admin-pill-tabs" role="tablist" aria-label="نوع نمودار">
              <button
                type="button"
                className="admin-pill-tab"
                data-active={chartType === "area"}
                onClick={() => setChartType("area")}
              >
                نمودار مساحتی / خطی
              </button>
              <button
                type="button"
                className="admin-pill-tab"
                data-active={chartType === "bar"}
                onClick={() => setChartType("bar")}
              >
                نمودار ستونی
              </button>
              {compact && (
                <Link
                  href="/admin/analytics"
                  className="admin-pill-tab"
                  style={{ textDecoration: "none" }}
                >
                  گزارش کامل تحلیلی ↙
                </Link>
              )}
            </div>
          </div>

          {/* Active Point Inspector Banner */}
          {activePoint ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
                gap: "10px",
                padding: "12px 14px",
                marginBottom: "14px",
                borderRadius: "12px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
              }}
            >
              <div>
                <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
                  تاریخ/بازه انتخاب‌شده
                </span>
                <strong style={{ fontSize: "13px", color: "#0f172a" }}>
                  {toPersianDigits(activePoint.label || activePoint.date)}
                </strong>
              </div>
              <div>
                <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
                  مبلغ فروش ناخالص
                </span>
                <strong style={{ fontSize: "13px", color: "#2563eb" }}>
                  {formatPriceToman(activePoint.revenueToman)}
                </strong>
              </div>
              <div>
                <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
                  سود خالص تخمینی
                </span>
                <strong style={{ fontSize: "13px", color: "#059669" }}>
                  {formatPriceToman(activePoint.netProfitToman)}
                </strong>
              </div>
              <div>
                <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
                  تعداد سفارش ثبت‌شده
                </span>
                <strong style={{ fontSize: "13px", color: "#7c3aed" }}>
                  {toPersianDigits(activePoint.ordersCount)} سفارش (
                  {toPersianDigits(activePoint.paidOrdersCount)} موفق)
                </strong>
              </div>
              <div>
                <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
                  میانگین مبلغ هر سفارش
                </span>
                <strong style={{ fontSize: "13px", color: "#334155" }}>
                  {formatPriceToman(activePoint.avgOrderValueToman)}
                </strong>
              </div>
            </div>
          ) : null}

          {/* Interactive SVG Chart */}
          <div
            className="admin-chart"
            style={{
              height: compact ? "215px" : "250px",
              padding: "8px 4px",
              border: "1px solid #edf2f7",
            }}
          >
            {loading && !data ? (
              <div
                style={{
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                در حال محاسبه آمار زنده سفارش‌ها و سود...
              </div>
            ) : svgPoints.length === 0 ? (
              <div
                style={{
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  color: "#64748b",
                  fontSize: "12px",
                }}
              >
                داده‌ای در این بازه زمانی یافت نشد.
              </div>
            ) : (
              <svg
                viewBox="0 0 720 205"
                role="img"
                aria-label={`نمودار ${activeOption.label}`}
                style={{ overflow: "visible" }}
              >
                <defs>
                  <linearGradient id="interactive-chart-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={activeOption.color} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={activeOption.color} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {[30, 78, 128, 178].map((yLine) => (
                  <line
                    key={yLine}
                    x1="20"
                    y1={yLine}
                    x2="700"
                    y2={yLine}
                    stroke="#eef2f6"
                    strokeDasharray="3 3"
                  />
                ))}

                {chartType === "area" ? (
                  <>
                    <polygon
                      points={areaPolygonStr}
                      fill="url(#interactive-chart-fill)"
                    />
                    <polyline
                      points={polylineStr}
                      fill="none"
                      stroke={activeOption.color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {svgPoints.map((p) => {
                      const isSelected = activeIdx === p.idx;
                      return (
                        <g
                          key={p.pt.date}
                          style={{ cursor: "pointer" }}
                          onMouseEnter={() => setActiveIdx(p.idx)}
                          onClick={() => setActiveIdx(p.idx)}
                        >
                          {isSelected && (
                            <line
                              x1={p.x}
                              y1={16}
                              x2={p.x}
                              y2={178}
                              stroke={activeOption.color}
                              strokeWidth="1.2"
                              strokeDasharray="4 3"
                            />
                          )}
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isSelected ? 6.5 : 4}
                            fill={isSelected ? "#fff" : activeOption.color}
                            stroke={activeOption.color}
                            strokeWidth={isSelected ? 3 : 1.5}
                          />
                          <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <>
                    {svgPoints.map((p) => {
                      const isSelected = activeIdx === p.idx;
                      const barW = Math.max(
                        8,
                        Math.min(28, 560 / Math.max(svgPoints.length, 1)),
                      );
                      const barH = Math.max(4, 178 - p.y);
                      return (
                        <g
                          key={p.pt.date}
                          style={{ cursor: "pointer" }}
                          onMouseEnter={() => setActiveIdx(p.idx)}
                          onClick={() => setActiveIdx(p.idx)}
                        >
                          <rect
                            x={p.x - barW / 2}
                            y={p.y}
                            width={barW}
                            height={barH}
                            rx={4}
                            fill={activeOption.color}
                            opacity={isSelected ? 1 : 0.68}
                          />
                        </g>
                      );
                    })}
                  </>
                )}

                {svgPoints
                  .filter(
                    (_, i) =>
                      svgPoints.length <= 10 ||
                      i === 0 ||
                      i === svgPoints.length - 1 ||
                      i % Math.ceil(svgPoints.length / 7) === 0,
                  )
                  .map((p) => (
                    <text
                      key={`lbl-${p.pt.date}`}
                      x={p.x}
                      y={197}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748b"
                    >
                      {toPersianDigits(p.pt.label || p.pt.date)}
                    </text>
                  ))}
              </svg>
            )}
          </div>
        </div>
      </section>

      {!compact && data ? (
        <>
          <section className="admin-kpis" aria-label="شاخص‌های کلیدی تحلیل">
            <article className="admin-kpi">
              <div className="admin-kpi-top">
                <span>مجموع فروش در بازه انتخابی</span>
                <AdminIcon name="analytics" />
              </div>
              <div className="admin-kpi-value">
                {formatPriceToman(data.kpis.totalRevenueToman)}
              </div>
              <div className="admin-kpi-foot">
                از {toPersianDigits(data.kpis.totalOrdersInRange)} سفارش ثبت‌شده
              </div>
            </article>
            <article className="admin-kpi">
              <div className="admin-kpi-top">
                <span>سود خالص تخمینی (بر اساس درصد سودها)</span>
                <AdminIcon name="payments" />
              </div>
              <div className="admin-kpi-value" style={{ color: "#059669" }}>
                {formatPriceToman(data.kpis.totalNetProfitToman)}
              </div>
              <div className="admin-kpi-foot">
                میانگین سبد خرید: {formatPriceToman(data.kpis.avgOrderValueToman)}
              </div>
            </article>
            <article className="admin-kpi">
              <div className="admin-kpi-top">
                <span>نرخ تکمیل و موفقیت سفارش‌ها</span>
                <AdminIcon name="customers" />
              </div>
              <div className="admin-kpi-value">
                ٪{toPersianDigits(data.kpis.completionRatePercent.toFixed(1))}
              </div>
              <div className="admin-kpi-foot">
                {toPersianDigits(data.kpis.successfulOrdersInRange)} سفارش موفق از{" "}
                {toPersianDigits(data.kpis.totalOrdersInRange)} سفارش
              </div>
            </article>
            <article className="admin-kpi">
              <div className="admin-kpi-top">
                <span>کل محصولات کاتالوگ</span>
                <AdminIcon name="products" />
              </div>
              <div className="admin-kpi-value">
                {toPersianDigits(data.kpis.totalCatalogProducts.toLocaleString("en-US"))}
              </div>
              <div className="admin-kpi-foot">
                {toPersianDigits(data.kpis.inStockProducts.toLocaleString("en-US"))} محصول موجود در انبار
              </div>
            </article>
          </section>

          <div className="admin-section-grid">
            <section className="admin-card">
              <header className="admin-card-head">
                <div>
                  <h2>پرفروش‌ترین قطعات در این بازه</h2>
                  <p>رتبه‌بندی بر اساس مبلغ فروش و تعداد قطعه فروخته‌شده در سفارش‌های واقعی</p>
                </div>
              </header>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>نام قطعه</th>
                      <th>کد فنی (SKU)</th>
                      <th>تعداد فروش</th>
                      <th>جمع فروش</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProducts.map((prod, idx) => (
                      <tr key={`${prod.productId}-${idx}`}>
                        <td style={{ whiteSpace: "normal", maxWidth: "240px" }}>
                          <strong>{prod.name}</strong>
                        </td>
                        <td>{prod.sku || "-"}</td>
                        <td>{toPersianDigits(prod.quantitySold)} عدد</td>
                        <td className="admin-order-id">
                          {formatPriceToman(prod.revenueToman)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="admin-card">
              <header className="admin-card-head">
                <div>
                  <h2>تفکیک شهرها، درگاه‌های پرداخت و وضعیت سفارش‌ها</h2>
                  <p>توزیع جغرافیایی و وضعیت پردازش سفارش‌های واقعی شیفتر</p>
                </div>
              </header>
              <div className="admin-card-body">
                <strong style={{ fontSize: "11px", display: "block", marginBottom: "8px" }}>
                  وضعیت سفارش‌ها
                </strong>
                <div className="admin-table-wrap" style={{ marginBottom: "14px" }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>وضعیت</th>
                        <th>تعداد</th>
                        <th>مبلغ کل</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.statusBreakdown.map((st) => (
                        <tr key={st.status}>
                          <td>
                            <span className="admin-status blue">{st.status}</span>
                          </td>
                          <td>{toPersianDigits(st.count)}</td>
                          <td>{formatPriceToman(st.revenueToman)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <strong style={{ fontSize: "11px", display: "block", marginBottom: "8px" }}>
                  برترین شهرهای سفارش‌دهنده
                </strong>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>شهر</th>
                        <th>تعداد سفارش</th>
                        <th>مجموع خرید</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.cityBreakdown.slice(0, 8).map((city) => (
                        <tr key={city.city}>
                          <td>
                            <strong>{city.city}</strong>
                          </td>
                          <td>{toPersianDigits(city.count)}</td>
                          <td>{formatPriceToman(city.revenueToman)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
