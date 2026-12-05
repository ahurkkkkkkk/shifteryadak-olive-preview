// Author: @mabae / ahura
import Link from "next/link";
import ShoppingFlowHeader from "./shopping/flow-header";

export default function NotFound() {
  return (
    <main className="shopping-page" dir="rtl">
      <ShoppingFlowHeader />

      <section
        style={{
          maxWidth: "960px",
          margin: "24px auto 48px",
          background: "#ffffff",
          border: "1px solid #dce3ed",
          borderRadius: "20px",
          padding: "32px",
          boxShadow: "0 10px 30px rgba(15, 23, 42, 0.04)",
        }}
      >
        <span
          style={{
            display: "inline-block",
            padding: "4px 12px",
            borderRadius: "999px",
            background: "#ebf1df",
            color: "#334420",
            fontSize: "12px",
            fontWeight: 800,
            marginBottom: "10px",
          }}
        >
          خطای ۴۰۴ · بازیابی هوشمند مسیر
        </span>
        <h1 style={{ fontSize: "24px", fontWeight: 900, margin: "0 0 10px", color: "#1d2518" }}>
          این آدرس پیدا نشد؛ شاید دنبال یکی از این صفحات بودید؟
        </h1>
        <p style={{ fontSize: "14px", color: "#5b6554", lineHeight: 1.9, margin: "0 0 20px" }}>
          ممکن است آدرس صفحه با غلط املایی تایپ شده باشد یا قطعه مورد نظر به دسته‌بندی جدیدی منتقل شده
          باشد. نام قطعه، کد فنی یا مدل موتورسیکلت را در کادر زیر بنویسید (حتی با غلط املایی یا فینگلیش):
        </p>

        <form
          action="/find-parts"
          method="get"
          role="search"
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "28px",
          }}
        >
          <input
            type="search"
            name="q"
            placeholder="مثلاً: لنت کلیک، زنجیر پالس، شمع NGK..."
            aria-label="جستجوی قطعه در شیفتر یدک"
            style={{
              flex: "1 1 280px",
              padding: "12px 16px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
            }}
          />
          <button
            type="submit"
            style={{
              padding: "12px 24px",
              borderRadius: "12px",
              border: 0,
              background: "#465a28",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            جستجوی هوشمند قطعه ←
          </button>
        </form>

        <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 12px", color: "#1d2518" }}>
          بخش‌های پرکاربرد فروشگاه شیفتر یدک:
        </h2>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            marginBottom: "28px",
          }}
        >
          <Link
            href="/"
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: "#334420",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            صفحه اصلی فروشگاه
          </Link>
          <Link
            href="/shop"
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: "#f1f5f9",
              color: "#1d2518",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            کاتالوگ کامل قطعات
          </Link>
          <Link
            href="/find-parts"
            style={{
              padding: "8px 14px",
              borderRadius: "10px",
              background: "#f1f5f9",
              color: "#1d2518",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            قطعه‌یاب تصویری و هوشمند
          </Link>
        </div>

      </section>
    </main>
  );
}
