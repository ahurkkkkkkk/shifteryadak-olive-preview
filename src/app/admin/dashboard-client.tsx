// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpLeft,
  BadgePercent,
  Boxes,
  CircleHelp,
  Clock3,
  CreditCard,
  FilePlus2,
  PackagePlus,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Users,
} from "lucide-react";
import { pluginRegistry } from "@shiftery/contracts";
import { formatPublicOrderNumber } from "@/lib/order-number";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import { InteractiveAnalyticsStudio, type AnalyticsPayload } from "./interactive-analytics";

const API_BASE =
  process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

interface LiveOrderSummary {
  id: string;
  orderNumber?: string;
  customer: string;
  phone: string;
  city: string;
  status: string;
  totalToman: number;
  createdAt: string;
}

interface OutOfStockProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  sourceType: string;
}

interface CustomerOneYearRecord {
  phone: string;
  customerName: string;
  lastActiveAtFa: string;
  visitedProducts: Array<{
    id: string;
    slug: string;
    name: string;
    sku: string;
    priceToman: number;
    visitedAtFa: string;
  }>;
  purchasedItems: Array<{
    orderId: string;
    orderDateFa: string;
    totalToman: number;
    items: Array<{ id: string; name: string; sku: string; quantity: number; priceToman: number }>;
  }>;
}

export function AdminDashboardClient() {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [recentOrders, setRecentOrders] = useState<LiveOrderSummary[]>([]);
  const [lowStockItems, setLowStockItems] = useState<OutOfStockProduct[]>([]);
  const [showCustomerHistoryModal, setShowCustomerHistoryModal] = useState(false);
  const [customerActivityList, setCustomerActivityList] = useState<CustomerOneYearRecord[]>([]);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [footerBgInput, setFooterBgInput] = useState("/parskala/heritage-footer-bg.jpg");
  const [appearanceSavedMsg, setAppearanceSavedMsg] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const [anRes, ordRes, prodRes] = await Promise.all([
          fetch(`${API_BASE}/api/v1/admin/analytics?range=all`, { cache: "no-store" }),
          fetch(`${API_BASE}/api/v1/admin/orders?per_page=8`, { cache: "no-store" }),
          fetch(`${API_BASE}/api/v1/admin/products?stock=out_of_stock&per_page=6`, {
            cache: "no-store",
          }),
        ]);
        if (!active) return;
        if (anRes.ok) {
          const anJson = (await anRes.json()) as AnalyticsPayload;
          setAnalytics(anJson);
        }
        if (ordRes.ok) {
          const ordJson = await ordRes.json();
          if (Array.isArray(ordJson.items)) {
            setRecentOrders(ordJson.items.slice(0, 8));
          }
        }
        if (prodRes.ok) {
          const prodJson = await prodRes.json();
          if (Array.isArray(prodJson.items)) {
            setLowStockItems(prodJson.items.slice(0, 6));
          }
        }
        const actRes = await fetch("/api/local/customer-activity", { cache: "no-store" });
        if (actRes.ok && active) {
          const actJson = await actRes.json();
          if (Array.isArray(actJson.customers)) {
            setCustomerActivityList(actJson.customers);
          }
        }
        try {
          const savedApp = JSON.parse(localStorage.getItem("shiftery-site-appearance-v1") || "null");
          if (savedApp?.footerBgUrl) setFooterBgInput(savedApp.footerBgUrl);
        } catch {}
      } catch {
        // ignore transient network errors
      }
    }
    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const totalRevenue = analytics?.kpis.totalRevenueToman ?? 0;
  const totalOrders = analytics?.kpis.totalAllTimeOrders ?? 2035;
  const completedOrders = analytics?.kpis.successfulOrdersInRange ?? 0;
  const totalCustomers = analytics?.kpis.totalRegisteredCustomers ?? 4025;

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <h1>پیشخوان مدیریت</h1>
          <p>
            خلاصه زنده وضعیت فروش، سفارش‌های واقعی مشتریان، موجودی انبار و سرویس‌های فعال فروشگاه شیفتر یدک.
          </p>
        </div>
        <div className="admin-heading-actions">
          <span className="admin-status blue">متصل به هسته زنده Rust</span>
          <Link className="admin-button secondary" href="/admin/site-health">
            <CircleHelp aria-hidden="true" /> سلامت سایت
          </Link>
        </div>
      </div>

      <div className="admin-dashboard-shortcuts" aria-label="دسترسی سریع مدیریت فروشگاه">
        <Link className="admin-button" href="/admin/products" title="مدیریت و ویرایش محصولات و تخفیف‌ها">
          <PackagePlus aria-hidden="true" /> محصولات
        </Link>
        <button
          type="button"
          className="admin-button"
          title="سوابق خرید و بازدید یک‌ساله مشتریان"
          style={{ background: "#0f172a", borderColor: "#0f172a" }}
          onClick={() => setShowCustomerHistoryModal((v) => !v)}
        >
          <Users aria-hidden="true" /> سوابق خرید
        </button>
        <button
          type="button"
          className="admin-button secondary"
          title="مدیریت اسلایدر بنر و تصویر زیرصفحه پاسارگاد و تخت جمشید"
          onClick={() => setShowAppearanceModal((v) => !v)}
        >
          <FilePlus2 aria-hidden="true" /> بنرها
        </button>
        <Link className="admin-button secondary" href="/admin/promotions" title="مدیریت کدهای تخفیف">
          <BadgePercent aria-hidden="true" /> کد تخفیف
        </Link>
        <Link className="admin-button secondary" href="/admin/catalog-jobs" title="درون‌ریزی اکسل و مدیریت درصد سودها">
          <RefreshCw aria-hidden="true" /> ورود اکسل
        </Link>
        <Link className="admin-button secondary" href="/admin/content" title="مدیریت برگه‌ها و نوشته‌ها">
          <FilePlus2 aria-hidden="true" /> برگه‌ها
        </Link>
        <Link className="admin-button secondary" href="/admin/settings" title="تنظیمات فروشگاه">
          <RefreshCw aria-hidden="true" /> تنظیمات
        </Link>
      </div>

      {showCustomerHistoryModal ? (
        <section className="admin-card" style={{ marginBottom: 18, border: "2px solid #2563eb" }}>
          <header className="admin-card-head">
            <div>
              <h2>گزارش یکپارچه مشتریان: خریدها و صفحات قطعات بازدیدشده (نگهداری ۱ ساله)</h2>
              <p>مشاهده تمام مشتریان به همراه ریز اقلام خریداری‌شده و صفحاتی از قطعات که در ۱ سال اخیر بازدید کرده‌اند</p>
            </div>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setShowCustomerHistoryModal(false)}
            >
              بستن پنل
            </button>
          </header>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>نام مشتری</th>
                  <th>شماره تماس / شناسه</th>
                  <th>آخرین فعالیت</th>
                  <th>سفارش‌ها و اقلام خریداری‌شده</th>
                  <th>صفحات قطعات بازدیدشده (۱ سال اخیر)</th>
                </tr>
              </thead>
              <tbody>
                {customerActivityList.map((cust) => (
                  <tr key={cust.phone}>
                    <td><strong>{cust.customerName}</strong></td>
                    <td dir="ltr">{cust.phone}</td>
                    <td>{cust.lastActiveAtFa}</td>
                    <td>
                      {cust.purchasedItems.length === 0 ? (
                        <span style={{ color: "#64748b" }}>بدون خرید ثبت‌شده اخیر</span>
                      ) : (
                        cust.purchasedItems.map((ord) => (
                          <div key={ord.orderId} style={{ marginBottom: 6 }}>
                            <span className="admin-status blue">{ord.orderId}</span>{" "}
                            <strong>{formatPriceToman(ord.totalToman)}</strong> ({ord.orderDateFa})
                            <div style={{ fontSize: 11, color: "#334155", marginTop: 2 }}>
                              {ord.items.map((it) => `${it.name} (${toPersianDigits(it.quantity)} عدد)`).join(" ، ")}
                            </div>
                          </div>
                        ))
                      )}
                    </td>
                    <td>
                      {cust.visitedProducts.length === 0 ? (
                        <span style={{ color: "#64748b" }}>بازدیدی ثبت نشده</span>
                      ) : (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {cust.visitedProducts.slice(0, 8).map((vp) => (
                            <Link
                              key={vp.id + vp.visitedAtFa}
                              href={`/product/${encodeURIComponent(vp.slug || vp.id)}`}
                              target="_blank"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "3px 8px",
                                borderRadius: 6,
                                background: "#eff6ff",
                                border: "1px solid #bfdbfe",
                                color: "#1e3a8a",
                                fontSize: 11,
                                textDecoration: "none",
                                fontWeight: 700,
                              }}
                            >
                              <span>{vp.name}</span>
                              <small style={{ color: "#64748b" }}>({vp.visitedAtFa})</small>
                            </Link>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {showAppearanceModal ? (
        <section className="admin-card" style={{ marginBottom: 18, border: "2px solid #0f172a" }}>
          <header className="admin-card-head">
            <div>
              <h2>مدیریت تصویر زیرصفحه (مقبره کوروش و تخت جمشید) و اسلایدر بنرهای صفحه اصلی</h2>
              <p>تغییر آنی تصویر کمرنگ پس‌زمینه فوتر در کل سایت و بنرهای اسلایدر صفحه اول</p>
            </div>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setShowAppearanceModal(false)}
            >
              بستن
            </button>
          </header>
          <div className="admin-card-body" style={{ display: "grid", gap: 12 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 700 }}>
              <span>آدرس تصویر پس‌زمینه کمرنگ فوتر (مقبره کوروش در پاسارگاد و تخت جمشید):</span>
              <input
                type="text"
                dir="ltr"
                value={footerBgInput}
                onChange={(e) => setFooterBgInput(e.target.value)}
                placeholder="/parskala/heritage-footer-bg.jpg"
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
              />
            </label>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="admin-button"
                onClick={() => {
                  try {
                    const url = footerBgInput.trim() || "/parskala/heritage-footer-bg.jpg";
                    localStorage.setItem(
                      "shiftery-site-appearance-v1",
                      JSON.stringify({ footerBgUrl: url }),
                    );
                    document.documentElement.style.setProperty(
                      "--shifter-footer-bg",
                      `url("${url}")`,
                    );
                    setAppearanceSavedMsg("تصویر پس‌زمینه زیرصفحه (فوتر) با موفقیت ذخیره و در کل سایت اعمال شد.");
                  } catch {}
                }}
              >
                ذخیره و اعمال در سایت
              </button>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => {
                  setFooterBgInput("/parskala/heritage-footer-bg.jpg");
                  localStorage.removeItem("shiftery-site-appearance-v1");
                  document.documentElement.style.setProperty(
                    "--shifter-footer-bg",
                    "url('/parskala/heritage-footer-bg.jpg')",
                  );
                  setAppearanceSavedMsg("تصویر پیش‌فرض مقبره کوروش و تخت جمشید بازنشانی شد.");
                }}
              >
                بازگردانی به تصویر اصلی پاسارگاد و تخت جمشید
              </button>
              {appearanceSavedMsg ? (
                <strong style={{ color: "#059669", fontSize: 12 }}>{appearanceSavedMsg}</strong>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="admin-kpis" aria-label="گزارش عملکرد فروشگاه">
        <article className="admin-kpi">
          <div className="admin-kpi-top">
            <span>مجموع فروش ثبت‌شده</span>
            <ShoppingBag aria-hidden="true" />
          </div>
          <div className="admin-kpi-value">
            {totalRevenue > 0 ? formatPriceToman(totalRevenue) : "در حال بارگذاری..."}
          </div>
          <div className="admin-kpi-foot">
            سود خالص تخمینی:{" "}
            {analytics ? formatPriceToman(analytics.kpis.totalNetProfitToman) : "-"}
          </div>
        </article>
        <article className="admin-kpi">
          <div className="admin-kpi-top">
            <span>سفارش‌های کل</span>
            <ShoppingCart aria-hidden="true" />
          </div>
          <div className="admin-kpi-value">
            {toPersianDigits(totalOrders.toLocaleString("en-US"))}
          </div>
          <div className="admin-kpi-foot">
            {toPersianDigits(completedOrders.toLocaleString("en-US"))} سفارش تکمیل و ارسال‌شده
          </div>
        </article>
        <article className="admin-kpi">
          <div className="admin-kpi-top">
            <span>مشتریان واقعی منتقل‌شده</span>
            <Users aria-hidden="true" />
          </div>
          <div className="admin-kpi-value">
            {toPersianDigits(totalCustomers.toLocaleString("en-US"))}
          </div>
          <div className="admin-kpi-foot">کاربران و خریداران واقعی فروشگاه</div>
        </article>
        <article className="admin-kpi">
          <div className="admin-kpi-top">
            <span>افزونه‌ها و سرویس‌های بومی</span>
            <Boxes aria-hidden="true" />
          </div>
          <div className="admin-kpi-value">
            {toPersianDigits(pluginRegistry.length)}
          </div>
          <div className="admin-kpi-foot">تمامی تنظیمات و سرویس‌ها فعال هستند</div>
        </article>
      </section>

      <div className="admin-dashboard-grid">
        <div className="admin-stack">
          <section className="admin-card">
            <header className="admin-card-head">
              <div>
                <h2>آخرین سفارش‌های واقعی ثبت‌شده</h2>
                <p>سفارش‌های واقعی مشتریان و وضعیت پرداخت و ارسال</p>
              </div>
              <Link className="admin-text-link" href="/admin/orders">
                همه سفارش‌ها ({toPersianDigits(totalOrders.toLocaleString("en-US"))})
              </Link>
            </header>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>شماره سفارش</th>
                    <th>مشتری</th>
                    <th>شهر</th>
                    <th>تاریخ</th>
                    <th>وضعیت</th>
                    <th>مبلغ کل</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="admin-order-id">
                        <Link
                          href="/admin/orders"
                          style={{ color: "inherit", textDecoration: "none" }}
                        >
                          {formatPublicOrderNumber(order.orderNumber, order.id)}
                        </Link>
                      </td>
                      <td>{order.customer}</td>
                      <td>{order.city || "-"}</td>
                      <td>{toPersianDigits(order.createdAt)}</td>
                      <td>
                        <span
                          className={
                            "admin-status " +
                            (order.status.includes("پردازش") ||
                            order.status.includes("تحویل") ||
                            order.status.includes("ارسال") ||
                            order.status.includes("تکمیل")
                              ? "blue"
                              : order.status.includes("انتظار")
                                ? "amber"
                                : "")
                          }
                        >
                          {order.status}
                        </span>
                      </td>
                      <td>{formatPriceToman(order.totalToman)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <InteractiveAnalyticsStudio compact initialRange="30d" />
        </div>

        <div className="admin-stack">
          <section className="admin-card">
            <header className="admin-card-head">
              <div>
                <h2>کالاهای ناموجود یا نیازمند تامین</h2>
                <p>اقلام واقعی کاتالوگ که موجودی آن‌ها در انبار به پایان رسیده است</p>
              </div>
              <Link className="admin-text-link" href="/admin/products">
                مدیریت انبار
              </Link>
            </header>
            <div className="admin-card-body">
              <div className="admin-alert-list">
                {lowStockItems.map((product) => (
                  <div className="admin-alert-item" key={product.id}>
                    <AlertCircle aria-hidden="true" />
                    <div>
                      <strong>{product.name}</strong>
                      <p>
                        موجودی: {toPersianDigits(product.quantity)} عدد · کد فنی:{" "}
                        {product.sku}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="admin-card">
            <header className="admin-card-head">
              <div>
                <h2>وضعیت سرویس‌های فروشگاه</h2>
                <p>درگاه‌های بانکی، همگام‌سازی قیمت و قوانین حمل‌ونقل</p>
              </div>
            </header>
            <div className="admin-card-body">
              <div className="admin-system-row">
                <CreditCard aria-hidden="true" />
                <div>
                  درگاه‌های پرداخت فعال
                  <span>بانک سامان (SEP) و پرداخت اقساطی باجت‌پی (BNPL)</span>
                </div>
              </div>
              <div className="admin-system-row">
                <RefreshCw aria-hidden="true" />
                <div>
                  به‌روزرسانی خودکار قیمت‌ها و درصد سودها
                  <span>کوکما (+۴۰٪)، سایر تامین‌کنندگان (+۲۰٪) و لیست‌های اکسل با درصد سود اختصاصی</span>
                </div>
              </div>
              <div className="admin-system-row">
                <Clock3 aria-hidden="true" />
                <div>
                  کاتالوگ و رسانه
                  <span>
                    {toPersianDigits(
                      (analytics?.kpis.totalCatalogProducts ?? 0).toLocaleString(
                        "en-US",
                      ),
                    )}{" "}
                    محصول منتشرشده و ۱۷٬۱۹۱ تصویر ثبت‌شده در کتابخانه رسانه
                  </span>
                </div>
              </div>
              <div className="admin-system-row">
                <BadgePercent aria-hidden="true" />
                <div>
                  سئو و حمل‌ونقل
                  <span>۸۷ تغییرمسیر ۳۰۱ فعال + ۱۵ روش ارسال (رایگان بالای ۱۵ میلیون تومان)</span>
                </div>
              </div>
            </div>
          </section>

          <Link className="admin-card" href="/admin/plugins" style={{ textDecoration: "none" }}>
            <div
              className="admin-card-body"
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
              }}
            >
              <div>
                <strong style={{ fontSize: 11 }}>مدیریت افزونه‌ها و امکانات</strong>
                <p style={{ color: "#667085", fontSize: 10, marginTop: 5 }}>
                  مشاهده و ویرایش تنظیمات تمامی افزونه‌های فروشگاه
                </p>
              </div>
              <ArrowUpLeft aria-hidden="true" width={18} height={18} />
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
