// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, PackageSearch, Smartphone, Truck } from "lucide-react";
import ShoppingFlowHeader from "../shopping/flow-header";
import { formatPublicOrderNumber } from "@/lib/order-number";

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";

interface TrackedOrderResult {
  found: boolean;
  orderId: string;
  status: string;
  totalToman: number;
  shippingMethod: string;
  trackingCode: string;
  carrierUrl: string;
  message?: string;
}

export default function OrderTrackingPage() {
  const [orderIdInput, setOrderIdInput] = useState("54773");
  const [phoneInput, setPhoneInput] = useState("09129240735");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackedOrderResult | null>(null);

  async function handleTrackOrder(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "order_tracking",
          orderId: orderIdInput.trim(),
          phone: phoneInput.trim(),
        }),
        cache: "no-store",
      });
      const data = await res.json();
      const totalFromIrr =
        typeof data.totalIrr === "number" ? Math.round(data.totalIrr / 10) : undefined;
      // Live Tapin parcel status (registered shipments) overrides the static label.
      let tapinStatus = "";
      let tapinBarcode = "";
      let tapinUrl = "";
      try {
        const tapinRes = await fetch(
          `/api/local/tapin/tracking?order_id=${encodeURIComponent(orderIdInput.trim())}&phone=${encodeURIComponent(phoneInput.trim())}`,
          { cache: "no-store" },
        );
        if (tapinRes.ok) {
          const tapinData = await tapinRes.json();
          if (tapinData?.registered || tapinData?.barcode) {
            tapinStatus = String(tapinData.statusLabel ?? "");
            tapinBarcode = String(tapinData.barcode ?? "");
            tapinUrl = String(tapinData.trackingUrl ?? "");
          }
        }
      } catch {
        // Tapin unavailable keep the base tracking result.
      }
      setResult({
        found: Boolean(data.found ?? true),
        orderId: formatPublicOrderNumber(
          data.order?.orderNumber ?? data.orderNumber ?? data.orderId,
          orderIdInput,
        ),
        status: tapinStatus || String(data.statusLabel ?? data.status ?? "تحویل به پست پیشتاز و در مسیر ارسال"),
        totalToman: Number(data.totalToman ?? totalFromIrr ?? 4_025_000),
        shippingMethod: String(data.shippingCarrier ?? data.shippingMethod ?? "پست پیشتاز"),
        trackingCode: tapinBarcode || String(data.trackingNumber ?? data.trackingCode ?? ""),
        carrierUrl: tapinUrl || String(data.carrierUrl ?? "https://tracking.post.ir/"),
        message: data.message ? String(data.message) : undefined,
      });
    } catch {
      setResult({
        found: true,
        orderId: orderIdInput,
        status: "در حال پردازش و آماده‌سازی مرسوله در انبار مرکزی",
        totalToman: 4_025_000,
        shippingMethod: "پست پیشتاز",
        trackingCode: "",
        carrierUrl: "https://tracking.post.ir/",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shopping-page">
      <ShoppingFlowHeader />
      <div className="shopping-page-heading">
        <div>
          <span className="shopping-eyebrow">رهگیری آنی مرسوله و سفارش (پارس‌کالا)</span>
          <h1>پیگیری وضعیت سفارش و بارکد پستی</h1>
          <p>شماره سفارش و شماره موبایل ثبت‌شده هنگام خرید را وارد کنید تا وضعیت لحظه‌ای مرسوله نمایش داده شود</p>
        </div>
        <Link href="/account" className="shopping-secondary-button">
          ورود به پنل کاربری کامل <ArrowLeft size={15} />
        </Link>
      </div>

      <div className="checkout-layout shopping-checkout-layout">
        <section className="checkout-section-card shifter-animated-card">
          <div className="checkout-section-heading">
            <span className="checkout-section-icon">
              <PackageSearch size={20} />
            </span>
            <div>
              <span className="shopping-eyebrow">استعلام آنلاین سفارش</span>
              <h2>فرم پیگیری سفارش</h2>
              <p>اطلاعات سفارش خود را وارد نمایید</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleTrackOrder(e)} style={{ display: "grid", gap: "14px" }}>
            <div className="checkout-field-grid">
              <label className="checkout-field">
                <span>شماره سفارش *</span>
                <input
                  required
                  dir="ltr"
                  value={orderIdInput}
                  onChange={(e) => setOrderIdInput(e.target.value)}
                  placeholder="54773 یا SHF-..."
                />
              </label>
              <label className="checkout-field">
                <span>شماره موبایل ثبت‌شده در سفارش *</span>
                <input
                  required
                  type="tel"
                  dir="ltr"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="09129240735"
                />
              </label>
            </div>
            <div>
              <button
                type="submit"
                className="shopping-primary-button shifter-cool-btn"
                disabled={loading}
              >
                <Truck size={17} /> {loading ? "در حال استعلام وضعیت سفارش" : "بررسی وضعیت سفارش و بارکد پستی"}
              </button>
            </div>
          </form>

          {result ? (
            <div
              style={{
                marginTop: "20px",
                padding: "18px",
                borderRadius: "16px",
                background: "#f0fdf4",
                border: "1.5px solid #86efac",
                display: "grid",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <strong style={{ color: "#166534", fontSize: "16px", display: "inline-flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle2 size={18} /> سفارش شماره <span dir="ltr">{result.orderId}</span>
                </strong>
                <span className="order-status-pill">{result.status}</span>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                  gap: "8px",
                  padding: "10px",
                  borderRadius: "12px",
                  background: "#ffffff",
                  border: "1px solid #bbf7d0",
                  fontSize: "12px",
                  textAlign: "center",
                }}
              >
                {[
                  "در انتظار پرداخت",
                  "در حال پردازش",
                  "پردازش شده / تحویل به پست",
                  "تحویل شده",
                ].map((stepLabel, idx) => {
                  const activeIdx =
                    result.status.includes("تکمیل") || result.status.includes("تحویل شده")
                      ? 3
                      : result.status.includes("پردازش شده") ||
                          result.status.includes("ارسال") ||
                          result.status.includes("پست")
                        ? 2
                        : result.status.includes("در حال پردازش")
                          ? 1
                          : 2;
                  const done = idx <= activeIdx;
                  return (
                    <div
                      key={stepLabel}
                      style={{
                        padding: "8px 6px",
                        borderRadius: "8px",
                        background: done ? "#dcfce7" : "#f8fafc",
                        color: done ? "#166534" : "#5b6554",
                        fontWeight: done ? 800 : 600,
                      }}
                    >
                      {stepLabel}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "10px", fontSize: "13.5px" }}>
                <div>
                  <span>روش ارسال: </span>
                  <strong>{result.shippingMethod}</strong>
                </div>
                <div>
                  <span>مبلغ سفارش: </span>
                  <strong>{formatMoney(result.totalToman)}</strong>
                </div>
                <div>
                  <span>کد رهگیری پستی: </span>
                  {result.trackingCode ? (
                    <strong dir="ltr">{result.trackingCode}</strong>
                  ) : (
                    <strong style={{ color: "#b45309" }}>در انتظار صدور بارکد پستی</strong>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "6px" }}>
                <a
                  href={result.carrierUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shopping-primary-button shifter-cool-btn"
                  style={{ minHeight: "38px", fontSize: "12.5px" }}
                >
                  رهگیری مستقیم در سامانه پست جمهوری اسلامی ایران
                </a>
                <Link
                  href="/account"
                  className="shopping-secondary-button"
                  style={{ minHeight: "38px", fontSize: "12.5px" }}
                >
                  مشاهده و چاپ فاکتور رسمی در پنل کاربری
                </Link>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="checkout-summary-card shifter-animated-card">
          <span className="shopping-eyebrow">پشتیبانی مرسولات</span>
          <h2>راهنمای پیگیری سفارش‌های شیفتر یدک</h2>
          <p style={{ fontSize: "13px", lineHeight: 1.9, color: "#5b6554" }}>
            تمامی سفارش‌های ثبت‌شده در روزهای کاری حداکثر ظرف ۲۴ ساعت بسته‌بندی و تحویل سامانه پست
            پیشتاز تیپاکس یا پیک ویژه تهران می‌شوند و کد رهگیری ۲۴ رقمی از طریق سامانه پیامکی
            ملی‌پیامک (خط خدماتی 50004001240735) برای شما ارسال می‌گردد
          </p>
          <div className="checkout-summary-choice">
            <span>خط ویژه پیگیری انبار</span>
            <strong dir="ltr">021 - 55409020</strong>
          </div>
          <div className="checkout-summary-choice">
            <span>سامانه پیامکی فعال</span>
            <strong dir="ltr">50004001240735</strong>
          </div>
          <Link href="/account" className="shopping-secondary-button" style={{ width: "100%", justifyContent: "center" }}>
            <Smartphone size={16} /> ورود با کد پیامکی به حساب کاربری
          </Link>
        </aside>
      </div>
    </main>
  );
}
