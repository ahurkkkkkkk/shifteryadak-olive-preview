// Author: @mabae / ahura
"use client";

import { useEffect, useState } from "react";
import ImportPreview from "./import-preview";
import {
  Activity,
  BadgePercent,
  Calculator,
  Download,
  FileSpreadsheet,
  FileText,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Truck,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export function OrderOperationsConsole() {
  const [orderId, setOrderId] = useState("1024");
  const [shipper, setShipper] = useState<"post" | "tipax">("post");
  const [trackingNumber, setTrackingNumber] = useState("298140501024");
  const [transportType, setTransportType] = useState("پیشتاز");
  const [postageDate, setPostageDate] = useState("1405/08/16");
  const [statusMsg, setStatusMsg] = useState("آماده ثبت کد رهگیری مرسوله و صدور فاکتور رسمی");
  const [invoiceHtml, setInvoiceHtml] = useState<string | null>(null);
  const [trackingResult, setTrackingResult] = useState<Record<string, unknown> | null>(null);

  async function saveOrderTracking() {
    setStatusMsg("در حال ثبت کد رهگیری پستی و ارسال پیامک خودکار به مشتری");
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/order-tracking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: Number(orderId) || 1024,
          shipper,
          trackingNumber,
          transportType,
          postageDate,
          statusAfterSave: "wc-completed",
        }),
      });
      const data = await res.json();
      setTrackingResult(data);
      setStatusMsg("کد رهگیری مرسوله ثبت شد و پیامک اطلاع‌رسانی برای مشتری ارسال گردید");
    } catch {
      setStatusMsg("خطا در ارتباط با سرویس رهگیری مرسوله در سرور راست");
    }
  }

  async function loadOfficialFactor() {
    setStatusMsg("در حال تولید فاکتور رسمی شمسی و بارکد Code128-B");
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/invoice/${encodeURIComponent(orderId)}?type=factor-1`);
      const data = await res.json();
      setInvoiceHtml(data?.html || null);
      setStatusMsg(`فاکتور رسمی سفارش ${orderId} با مبلغ به حروف فارسی و بارکد تولید شد`);
    } catch {
      setStatusMsg("خطا در دریافت فاکتور رسمی از سرور راست");
    }
  }

  async function triggerOrderRefund() {
    setStatusMsg(`در حال ثبت درخواست استرداد وجه برای سفارش ${orderId}`);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/orders/${encodeURIComponent(orderId)}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "درخواست مدیر مالی از پنل سفارش‌ها" }),
      });
      const data = await res.json();
      setTrackingResult(data);
      setStatusMsg(`درخواست استرداد سفارش ${orderId} در سیستم ثبت شد`);
    } catch {
      setStatusMsg("خطا در ثبت استرداد سفارش");
    }
  }

  return (
    <section className="admin-card" style={{ marginBottom: 15 }}>
      <header className="admin-card-head">
        <div>
          <h2>کنسول زنده رهگیری پستی و فاکتور رسمی (PRK Order Tracking & Factor)</h2>
          <p>ثبت کد رهگیری پست و تیپاکس همراه با پیامک خودکار و صدور فاکتور رسمی با بارکد Code128</p>
        </div>
        <span className="admin-status blue">متصل به Rust API</span>
      </header>
      <div className="admin-card-body">
        <div className="admin-local-fields">
          <label className="admin-local-field">
            <span className="admin-local-label">شماره سفارش</span>
            <input className="admin-settings-search" value={orderId} onChange={(e) => setOrderId(e.target.value)} />
          </label>
          <label className="admin-local-field">
            <span className="admin-local-label">شرکت حمل‌ونقل</span>
            <select
              className="admin-settings-search"
              value={shipper}
              onChange={(e) => setShipper(e.target.value as "post" | "tipax")}
            >
              <option value="post">پست جمهوری اسلامی ایران (tracking.post.ir)</option>
              <option value="tipax">تیپاکس (tipaxco.com/tracking)</option>
            </select>
          </label>
          <label className="admin-local-field">
            <span className="admin-local-label">کد رهگیری مرسوله</span>
            <input
              className="admin-settings-search"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
            />
          </label>
          <label className="admin-local-field">
            <span className="admin-local-label">نوع ارسال و تاریخ تحویل به پست</span>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="admin-settings-search"
                value={transportType}
                onChange={(e) => setTransportType(e.target.value)}
                placeholder="نوع ارسال"
              />
              <input
                className="admin-settings-search"
                value={postageDate}
                onChange={(e) => setPostageDate(e.target.value)}
                placeholder="تاریخ شمسی"
              />
            </div>
          </label>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
          <button type="button" className="admin-button" onClick={() => void saveOrderTracking()}>
            <Truck aria-hidden="true" /> ثبت کد رهگیری و ارسال پیامک
          </button>
          <button type="button" className="admin-button secondary" onClick={() => void loadOfficialFactor()}>
            <FileText aria-hidden="true" /> مشاهده فاکتور رسمی و بارکد پستی
          </button>
          <button type="button" className="admin-button secondary" onClick={() => void triggerOrderRefund()}>
            <RefreshCw aria-hidden="true" /> ثبت استرداد وجه سفارش
          </button>
        </div>

        <p className="admin-local-help" style={{ marginTop: 10 }}>{statusMsg}</p>

        {trackingResult && (
          <pre
            style={{
              marginTop: 10,
              padding: 12,
              borderRadius: 10,
              background: "#0f172a",
              color: "#e2e8f0",
              fontSize: 12,
              overflowX: "auto",
              direction: "ltr",
            }}
          >
            {JSON.stringify(trackingResult, null, 2)}
          </pre>
        )}

        {invoiceHtml && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 12,
              border: "1px solid #cbd5e1",
              background: "#fff",
            }}
            dangerouslySetInnerHTML={{ __html: invoiceHtml }}
          />
        )}
      </div>
    </section>
  );
}

interface MappedProductRow {
  productId: string;
  sku: string;
  title: string;
  sourceDomain: string;
  sourceUrl: string;
  supplierBasePrice: number;
  customMarkupPercent?: number | null;
  regularPrice: number;
  stockStatus: string;
  lastRefreshStatus: string;
  lastRefreshAt: number;
}

const fmtToman = (n: number) => new Intl.NumberFormat("fa-IR").format(Math.round(n || 0)) + " تومان";

export type AhuraConsoleTab = "markups" | "products" | "bulk" | "scrapers" | "workbook" | "diagnostics";

const FIXED_TAB_META: Record<AhuraConsoleTab, { title: string; desc: string }> = {
  markups: { title: "درصد سود منابع و ماشین‌حساب سود", desc: "درصد سود هر منبع تامین‌کننده و محاسبه زنده قیمت فروش از قیمت پایه." },
  products: { title: "درصد سود اختصاصی هر کالا", desc: "جستجوی کالاهای متصل به تامین‌کننده و تنظیم درصد سود تکی هر محصول." },
  bulk: { title: "عملیات تغییر قیمت دسته‌جمعی", desc: "افزایش/کاهش درصدی یا ثابت قیمت‌ها به‌صورت گروهی با گرد کردن به هزار تومان." },
  scrapers: { title: "اسکرپرهای زنده و کشف کالای جدید", desc: "وضعیت اسکرپرهای کوکما و سایت‌های همکار و اجرای دستی همگام‌سازی." },
  workbook: { title: "درون‌ریزی و پیش‌نمایش اکسل (XLSX)", desc: "پیش‌نمایش و بررسی فایل‌های اکسل لیست قیمت پیش از درون‌ریزی." },
  diagnostics: { title: "عیب‌یابی ۱۰ شاخص و گزارش CSV", desc: "بررسی سلامت قیمت‌ها، منابع و ناهمخوانی‌ها به‌همراه خروجی گزارش." },
};

export function AhuraWorkerLiveConsole({ fixedTab }: { fixedTab?: AhuraConsoleTab } = {}) {
  const [activeTab, setActiveTab] = useState<AhuraConsoleTab>(fixedTab ?? "markups");
  const [statusMsg, setStatusMsg] = useState(
    "پنل جامع مدیریت درصد سود (Markup %)، اسکرپرهای زنده و همگام‌سازی قیمت تامین‌کنندگان آماده است",
  );
  const [workerPayload, setWorkerPayload] = useState<Record<string, unknown> | null>(null);

  // 1. Source Markups State (درصد سود هر منبع)
  const [sourceMarkups, setSourceMarkups] = useState<Record<string, number>>({
    "cookma.ir": 40,
    "mrkasket.com": 20,
    "starcyclet.com": 20,
    "gazzero.com": 20,
    "kolahkasket.com": 20,
    alternate: 15,
    excel: 15,
    profitpulse: 10,
  });
  const [exchangeRateIrr, setExchangeRateIrr] = useState<number>(180000);

  // 2. Per-Product درصد سود Search & Override State
  const [productQuery, setProductQuery] = useState("");
  const [productSourceFilter, setProductSourceFilter] = useState("");
  const [mappedProducts, setMappedProducts] = useState<MappedProductRow[]>([]);
  const [editingMarkups, setEditingMarkups] = useState<Record<string, number>>({});
  const [loadingProducts, setLoadingProducts] = useState(false);

  // 3. Bulk Price Operations Studio (`panel.go` 1:1 + improved)
  const [bulkOp, setBulkOp] = useState<
    "percent_increase" | "percent_decrease" | "fixed_increase" | "fixed_decrease" | "set_fixed"
  >("percent_increase");
  const [bulkVal, setBulkVal] = useState<number>(10);
  const [bulkSource, setBulkSource] = useState<string>("all");
  const [roundToThousand, setRoundToThousand] = useState<boolean>(true);
  const [scrapingNow, setScrapingNow] = useState(false);

  // 4. Live درصد سود Calculator Preview
  const [calcBasePrice, setCalcBasePrice] = useState<number>(850000);
  const [calcPercent, setCalcPercent] = useState<number>(40);

  // 5. Workbook / XLSX Preview State
  const [workbookCsv, setWorkbookCsv] = useState<string>(
    "کد کالا,نام قطعه,قیمت فروش,موجودی\nDEMO-BRAKE-001,لنت ترمز جلو سرامیکی کلیک ۱۵۰,495000,15\nDEMO-SPARK-002,شمع ایریدیوم NGK اصلی,690000,8\nDEMO-BELT-003,تسمه تایم اصلی هوندا کلیک,1680000,5",
  );
  const [workbookPreview, setWorkbookPreview] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    void checkAhuraStatus();
    void searchMappedProductsList("", "");
  }, []);

  async function checkAhuraStatus() {
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/status`);
      const data = await res.json();
      setWorkerPayload(data);
      const sm = data?.stats?.sourceMarkups;
      if (sm && typeof sm === "object") {
        setSourceMarkups((prev) => ({
          ...prev,
          "cookma.ir": Number(sm["cookma.ir"] ?? prev["cookma.ir"]),
          "mrkasket.com": Number(sm["mrkasket.com"] ?? prev["mrkasket.com"]),
          "starcyclet.com": Number(sm["starcyclet.com"] ?? prev["starcyclet.com"]),
          "gazzero.com": Number(sm["gazzero.com"] ?? prev["gazzero.com"]),
          "kolahkasket.com": Number(sm["kolahkasket.com"] ?? prev["kolahkasket.com"]),
          alternate: Number(sm.alternate ?? prev.alternate),
          excel: Number(sm.excel ?? prev.excel),
          profitpulse: Number(sm.profitpulse ?? prev.profitpulse),
        }));
        if (sm.profitpulseExchangeRateIrr) {
          setExchangeRateIrr(Number(sm.profitpulseExchangeRateIrr));
        }
      }
    } catch {
      // ignore initial status error
    }
  }

  async function searchMappedProductsList(q = productQuery, src = productSourceFilter) {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (src.trim()) params.set("source", src.trim());
      params.set("limit", "50");
      const res = await fetch(`${API_BASE}/api/v1/ahura/products?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data?.items)) {
        setMappedProducts(data.items as MappedProductRow[]);
        const nextEdits: Record<string, number> = {};
        for (const item of data.items as MappedProductRow[]) {
          const fallbackPct = sourceMarkups[item.sourceDomain] ?? 20;
          nextEdits[item.productId] =
            typeof item.customMarkupPercent === "number" ? item.customMarkupPercent : fallbackPct;
        }
        setEditingMarkups(nextEdits);
      }
    } catch {
      setStatusMsg("خطا در جستجوی لیست محصولات متصل به تامین‌کننده");
    } finally {
      setLoadingProducts(false);
    }
  }

  async function saveSourceMarkup(sourceDomain: string, markupPercent: number) {
    setStatusMsg(`در حال اعمال درصد سود ${markupPercent}٪ برای منبع ${sourceDomain} و بازمحاسبه قیمت‌ها...`);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/markup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceDomain,
          markupPercent: Math.round(markupPercent),
        }),
      });
      const data = await res.json();
      setWorkerPayload(data);
      const repriced = Number(data?.persistedPriceUpdates ?? data?.repricedProducts ?? 0);
      const mapped = Number(data?.persistedSourceMappings ?? 0);
      if (data?.ok === false) {
        setStatusMsg(`خطا در اعمال درصد سود: ${data?.error ?? "نامشخص"}`);
      } else {
        setStatusMsg(
          `درصد سود ${markupPercent}٪ برای منبع ${sourceDomain} ذخیره شد (${repriced} کالا بازمحاسبه شد، ${mapped} منبع به‌روزرسانی شد)`,
        );
      }
      await checkAhuraStatus();
      await searchMappedProductsList();
    } catch {
      setStatusMsg("خطا در ذخیره درصد سود منبع");
    }
  }

  async function scrapePricesNow() {
    setScrapingNow(true);
    setStatusMsg("در حال اسکرپ و بروزرسانی قیمت‌ها از تامین‌کنندگان...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/price-sync/scrape-now`, { method: "POST" });
      const data = await res.json();
      if (data?.ok) {
        setStatusMsg(data?.message ?? "اسکرپ آغاز شد؛ قیمت‌ها تا چند دقیقه دیگر بروزرسانی می‌شوند.");
      } else {
        setStatusMsg(`خطا در شروع اسکرپ: ${data?.message ?? "نامشخص"}`);
      }
    } catch {
      setStatusMsg("خطا در ارتباط با سرور برای بروزرسانی قیمت‌ها");
    } finally {
      setScrapingNow(false);
    }
  }

  async function saveProductCustomMarkup(productId: string) {
    const pct = editingMarkups[productId] ?? 20;
    setStatusMsg(`در حال ثبت درصد سود اختصاصی ${pct}٪ برای محصول ${productId}...`);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/markup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          markupPercent: Math.round(pct),
        }),
      });
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg(
        `درصد سود اختصاصی ${pct}٪ برای محصول ${productId} اعمال شد و قیمت فروش به ${fmtToman(data?.mapping?.regularPrice ?? 0)} تغییر یافت`,
      );
      await searchMappedProductsList();
      await checkAhuraStatus();
    } catch {
      setStatusMsg("خطا در ثبت درصد سود اختصاصی محصول");
    }
  }

  async function refreshSingleMappedProduct(productId: string, sourceDomain: string) {
    const pct = editingMarkups[productId] ?? sourceMarkups[sourceDomain] ?? 20;
    setStatusMsg(`در حال استعلام قیمت لحظه‌ای محصول ${productId} از ${sourceDomain} با سود ${pct}٪...`);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/ahura/product-refresh?productId=${encodeURIComponent(productId)}`,
        { method: "POST" },
      );
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg(
        `قیمت محصول ${productId} از منبع ${sourceDomain} بروزرسانی شد: قیمت نهایی ${fmtToman(data?.finalPrice ?? 0)}`,
      );
      await searchMappedProductsList();
    } catch {
      setStatusMsg("خطا در بروزرسانی لحظه‌ای محصول");
    }
  }

  async function runFullSupplierSyncAndProfitPulse() {
    setStatusMsg("در حال اجرای کامل همگام‌سازی تامین‌کنندگان و محاسبه سود ProfitPulse...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/pricing/sync-run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cookmaMarkupPercent: sourceMarkups["cookma.ir"] ?? 40,
          othersMarkupPercent: sourceMarkups["mrkasket.com"] ?? 20,
          haniMotorMarkupPercent: sourceMarkups.excel ?? 15,
          exchangeRateIrr,
          globalProfitPercent: sourceMarkups.profitpulse ?? 10,
          enforceZeroPriceOutOfStock: true,
        }),
      });
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg(
        `همگام‌سازی کامل و محاسبه درصد سود انجام شد (${data?.updatedInStockCount ?? 0} کالای موجود بروزرسانی شد)`,
      );
    } catch {
      setStatusMsg("خطا در اجرای همگام‌سازی جامع قیمت‌ها");
    }
  }

  async function executeBulkPriceOperation() {
    setStatusMsg("در حال اجرای عملیات تغییر قیمت دسته‌جمعی روی کاتالوگ...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/bulk-operation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: bulkOp,
          value: bulkVal,
          sourceDomain: bulkSource,
          roundToThousand,
        }),
      });
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg(`عملیات دسته‌جمعی روی ${data?.updatedProducts ?? 0} محصول با موفقیت اعمال شد`);
      await searchMappedProductsList();
      await checkAhuraStatus();
    } catch {
      setStatusMsg("خطا در اجرای عملیات قیمت دسته‌جمعی");
    }
  }

  async function runScrapeAllSitesNow() {
    setStatusMsg("در حال اجرای اسکرپرهای کوکما، ۴ سایت رقیب و تامین‌کنندگان جایگزین (آریاسیکلت و فاموسیکلت)...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/scrape-all`, { method: "POST" });
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg(
        `اسکرپ و همگام‌سازی کامل شد: کوکما (${data?.cookmaScrapedCount ?? 0} رکورد)، ۴ سایت رقیب (${data?.otherSitesScrapedCount ?? 0} رکورد) + پاکسازی کش و آپدیت جدول جستجو`,
      );
      await searchMappedProductsList();
      await checkAhuraStatus();
    } catch {
      setStatusMsg("خطا در اجرای اسکرپرهای زنده");
    }
  }

  async function loadNewOtherProductsPreview() {
    setStatusMsg("در حال مقایسه خروجی ۴ سایت رقیب با فایل مرجع (other_new_products.go)...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/new-other-products`);
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg("لیست کالاهای جدید کشف‌شده در مسترکلاه، گازرو، استارسیکلت و کلاه کاسکت دریافت شد");
    } catch {
      setStatusMsg("خطا در دریافت کالاهای جدید سایت‌های دیگر");
    }
  }

  async function runWorkbookDiffPreview() {
    setStatusMsg("در حال تجزیه ستون‌های فایل اکسل/CSV و مقایسه با قیمت‌های فعلی کاتالوگ (xlsx.go)...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura/workbook-preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: workbookCsv }),
      });
      const data = await res.json();
      setWorkbookPreview(data);
      setWorkerPayload(data);
      setStatusMsg(`پیش‌نمایش فایل اکسل/CSV آماده شد (${data?.rowCount ?? 0} ردیف بررسی شد)`);
    } catch {
      setStatusMsg("خطا در پیش‌نمایش فایل اکسل/CSV");
    }
  }

  async function loadAhuraDiagnostics() {
    setStatusMsg("در حال اجرای عیب‌یابی ۱۰ شاخص سلامت قیمت و گروه‌بندی لیست‌های اکسل (Levenshtein)...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/diagnostics`);
      const data = await res.json();
      setWorkerPayload(data);
      setStatusMsg("گزارش کامل عیب‌یابی اتصال محصولات و گروه‌های اکسل دریافت شد");
    } catch {
      setStatusMsg("خطا در اجرای عیب‌یابی اهورا");
    }
  }

  async function exportPriceReportCsv() {
    setStatusMsg("در حال تولید خروجی CSV گزارش کامل قیمت‌ها و درصد سود (با محافظت Formula Injection)...");
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/export-csv`);
      const data = await res.json();
      setWorkerPayload(data);
      if (data?.csv && typeof window !== "undefined") {
        const blob = new Blob([data.csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = data.filename || "ahura-price-report.csv";
        a.click();
        URL.revokeObjectURL(url);
      }
      setStatusMsg("فایل گزارش کامل قیمت‌ها و درصد سود (CSV) آماده و دانلود شد");
    } catch {
      setStatusMsg("خطا در دریافت خروجی CSV گزارش قیمت");
    }
  }

  const calcMarkedPrice =
    Math.round(((calcBasePrice * (100 + calcPercent)) / 100) / 1000) * 1000;
  const calcNetProfit = Math.max(0, calcMarkedPrice - calcBasePrice);

  const sourceRows: Array<{ domain: string; title: string; badge: string; desc: string }> = [
    {
      domain: "cookma.ir",
      title: "تامین‌کننده اصلی کوکما (Cookma)",
      badge: "اصلی · هر ۱۵ دقیقه",
      desc: "اسکرپر اختصاصی cookma.go با نرمال‌سازی هش، قیمت پایه و گرد کردن به ضریب ۱٬۰۰۰ تومان",
    },
    {
      domain: "mrkasket.com",
      title: "سایت رقیب ۱: مسترکلاه (MrKasket)",
      badge: "اسکرپر others.go",
      desc: "خواندن خودکار قیمت کلاه کاسکت و تجهیزات از mrkasket.com با تشخیص تگ قیمت ووکامرس",
    },
    {
      domain: "starcyclet.com",
      title: "سایت رقیب ۲: استارسیکلت (StarCycle)",
      badge: "اسکرپر others.go",
      desc: "همگام‌سازی مستقیم قیمت قطعات یدکی از starcyclet.com",
    },
    {
      domain: "gazzero.com",
      title: "سایت رقیب ۳: گازرو (Gazzero)",
      badge: "اسکرپر others.go",
      desc: "پایش و اعمال درصد سود روی محصولات متصل به gazzero.com",
    },
    {
      domain: "kolahkasket.com",
      title: "سایت رقیب ۴: کلاه کاسکت (KolahKasket)",
      badge: "اسکرپر کاتالوگ",
      desc: "پایش صفحه‌به‌صفحه فروشگاه kolahkasket.com/shop و استخراج کالاهای جدید",
    },
    {
      domain: "alternate",
      title: "منابع جایگزین ناموجودها (آریاسیکلت و فاموسیکلت)",
      badge: "alternate_prices.go",
      desc: "تامین خودکار قیمت کالاهای ناموجود از ariacyclet.com و famocyclet.com (۱۰ قطعه پرمصرف)",
    },
    {
      domain: "excel",
      title: "لیست‌های اکسل همکاران (شرکت هانی موتور)",
      badge: "xlsx.go + Levenshtein",
      desc: "تشخیص هوشمند ستون‌های کد، نام و قیمت ریال/تومان و گروه‌بندی خودکار نسخه‌های اکسل",
    },
    {
      domain: "profitpulse",
      title: "ضریب سود پایه سراسری (ProfitPulse)",
      badge: "محاسبه‌گر نرخ ارز",
      desc: "محاسبه قیمت فروش از روی قیمت خرید دلاری/پایه بر اساس نرخ ارز مرجع و درصد سود کل",
    },
  ];

  return (
    <section className="admin-card" style={{ marginBottom: 15 }}>
      <header className="admin-card-head">
        <div>
          <h2>{fixedTab ? FIXED_TAB_META[fixedTab].title : "پنل جامع مدیریت درصد سود (Markup %)، اسکرپرها و همگام‌سازی قیمت (Ahura v1.6.0 + ProfitPulse)"}</h2>
          <p>
            {fixedTab ? FIXED_TAB_META[fixedTab].desc : "پورت ۱۰۰٪ خط‌به‌خط و ارتقایافته از Go Worker (`cookma.go`, `others.go`, `markup.go`, `alternate_prices.go`, `xlsx.go`, `panel.go`)، افزونه `ahura-price-manager.php` و `csv-compare-sync.php`"}
          </p>
        </div>
        <span className="admin-status blue">متصل به هسته Rust</span>
      </header>

      <div className="admin-card-body">
        {/* Sub-navigation Tabs (hidden when a single panel is rendered as its own page) */}
        {!fixedTab && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 6,
            padding: 6,
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          {[
            { id: "markups", label: "۱. درصد سود منابع و ماشین‌حساب سود", icon: BadgePercent },
            { id: "products", label: "۲. درصد سود اختصاصی هر کالا (تکی)", icon: Search },
            { id: "bulk", label: "۳. عملیات تغییر قیمت دسته‌جمعی", icon: Calculator },
            { id: "scrapers", label: "۴. اسکرپرهای زنده و کشف کالای جدید", icon: RefreshCw },
            { id: "workbook", label: "۵. درون‌ریزی و پیش‌نمایش اکسل (XLSX)", icon: FileSpreadsheet },
            { id: "diagnostics", label: "۶. عیب‌یابی ۱۰ شاخص و گزارش CSV", icon: ShieldCheck },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={active ? "admin-button" : "admin-button secondary"}
                style={{ flex: "1 1 auto", justifyContent: "center", fontSize: 11.5 }}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
              >
                <Icon aria-hidden="true" width={14} height={14} /> {t.label}
              </button>
            );
          })}
        </div>
        )}

        {/* TAB 1: Per-Source درصد سود & Live Calculator */}
        {activeTab === "markups" && (
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
                padding: 12,
                borderRadius: 8,
                border: "1px solid #dce3ed",
                background: "#f8fafc",
                marginBottom: 14,
              }}
            >
              <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.7 }}>
                <strong>بروزرسانی دستی قیمت‌ها:</strong> اسکرپ فوری از کوکما و سایت‌های همکار و اعمال قیمت‌های جدید در فروشگاه (بدون انتظار برای برنامه ساعتی).
              </div>
              <button
                type="button"
                className="admin-button"
                disabled={scrapingNow}
                onClick={() => void scrapePricesNow()}
                style={{ whiteSpace: "nowrap" }}
              >
                {scrapingNow ? "در حال بروزرسانی..." : "بروزرسانی قیمت‌ها (اسکرپ فوری)"}
              </button>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
                marginBottom: 16,
              }}
            >
              {sourceRows.map((row) => {
                const val = sourceMarkups[row.domain] ?? 20;
                return (
                  <div
                    key={row.domain}
                    style={{
                      padding: 12,
                      borderRadius: 8,
                      border: "1px solid #dce3ed",
                      background: "#ffffff",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontSize: 12, color: "#0f172a" }}>{row.title}</strong>
                      <span className="admin-status blue">{row.badge}</span>
                    </div>
                    <p style={{ fontSize: 11, color: "#64748b", margin: 0, lineHeight: 1.6 }}>{row.desc}</p>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: "auto", paddingTop: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 700, color: "#334155", whiteSpace: "nowrap" }}>
                        درصد سود:
                      </label>
                      <input
                        type="number"
                        min={-50}
                        max={500}
                        step={1}
                        className="admin-settings-search"
                        style={{ width: 80, textAlign: "center", fontWeight: 800 }}
                        value={val}
                        onChange={(e) =>
                          setSourceMarkups((prev) => ({
                            ...prev,
                            [row.domain]: Number(e.target.value) || 0,
                          }))
                        }
                      />
                      <span style={{ fontSize: 12, fontWeight: 800, color: "#1d4ed8" }}>٪</span>
                      <button
                        type="button"
                        className="admin-button"
                        style={{ marginRight: "auto", paddingInline: 10 }}
                        onClick={() => void saveSourceMarkup(row.domain, val)}
                      >
                        ثبت و اعمال
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Profit & Rounding Calculator Box */}
            <div
              style={{
                padding: 14,
                borderRadius: 8,
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 12.5, color: "#1e3a8a" }}>
                  ماشین‌حساب زنده فرمول قیمت‌گذاری اهورا (`cookmaMarkedPrice` با گرد کردن ۱٬۰۰۰ تومان)
                </strong>
                <p style={{ fontSize: 11, color: "#475569", margin: "4px 0 0" }}>
                  فرمول دقیق: `round((basePrice * (100 + markupPercent) / 100) / 1000) * 1000`
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                <label style={{ fontSize: 11.5 }}>
                  قیمت خرید پایه (تومان):{" "}
                  <input
                    type="number"
                    className="admin-settings-search"
                    style={{ width: 120 }}
                    value={calcBasePrice}
                    onChange={(e) => setCalcBasePrice(Number(e.target.value) || 0)}
                  />
                </label>
                <label style={{ fontSize: 11.5 }}>
                  درصد سود (%):{" "}
                  <input
                    type="number"
                    className="admin-settings-search"
                    style={{ width: 70 }}
                    value={calcPercent}
                    onChange={(e) => setCalcPercent(Number(e.target.value) || 0)}
                  />
                </label>
                <div
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    background: "#ffffff",
                    border: "1px solid #93c5fd",
                    fontSize: 12,
                  }}
                >
                  قیمت نهایی فروش: <strong style={{ color: "#1d4ed8" }}>{fmtToman(calcMarkedPrice)}</strong> · سود خالص:{" "}
                  <strong style={{ color: "#15803d" }}>{fmtToman(calcNetProfit)}</strong>
                </div>
                <button type="button" className="admin-button" onClick={() => void runFullSupplierSyncAndProfitPulse()}>
                  <Play aria-hidden="true" /> اجرای همگام‌سازی سراسری با این ضرایب
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Per-Product درصد سود Search & Override */}
        {activeTab === "products" && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
              <input
                type="search"
                className="admin-settings-search"
                style={{ flex: "1 1 240px" }}
                placeholder="جستجوی نام قطعه، کد فنی (SKU) یا شناسه محصول..."
                value={productQuery}
                onChange={(e) => {
                  setProductQuery(e.target.value);
                  void searchMappedProductsList(e.target.value, productSourceFilter);
                }}
              />
              <select
                className="admin-settings-search"
                style={{ width: 220 }}
                value={productSourceFilter}
                onChange={(e) => {
                  setProductSourceFilter(e.target.value);
                  void searchMappedProductsList(productQuery, e.target.value);
                }}
              >
                <option value="">همه منابع تامین‌کننده</option>
                <option value="cookma.ir">کوکما (cookma.ir)</option>
                <option value="mrkasket.com">مسترکلاه (mrkasket.com)</option>
                <option value="starcyclet.com">استارسیکلت (starcyclet.com)</option>
                <option value="gazzero.com">گازرو (gazzero.com)</option>
                <option value="kolahkasket.com">کلاه کاسکت (kolahkasket.com)</option>
              </select>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => void searchMappedProductsList(productQuery, productSourceFilter)}
              >
                <RefreshCw aria-hidden="true" /> بازخوانی لیست ({mappedProducts.length} کالا)
              </button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>نام قطعه و کد فنی</th>
                    <th>منبع تامین‌کننده</th>
                    <th>قیمت خرید پایه</th>
                    <th>درصد سود اختصاصی (%)</th>
                    <th>قیمت فروش فعلی</th>
                    <th>سود خالص هر عدد</th>
                    <th>عملیات زنده</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingProducts ? (
                    <tr>
                      <td colSpan={7}>در حال بارگذاری محصولات متصل به تامین‌کننده...</td>
                    </tr>
                  ) : mappedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7}>محصولی با این مشخصات یافت نشد.</td>
                    </tr>
                  ) : (
                    mappedProducts.slice(0, 20).map((item) => {
                      const editPct =
                        editingMarkups[item.productId] ??
                        item.customMarkupPercent ??
                        sourceMarkups[item.sourceDomain] ??
                        20;
                      const profitToman = Math.max(0, item.regularPrice - item.supplierBasePrice);
                      return (
                        <tr key={item.productId}>
                          <td>
                            <strong>{item.title}</strong>
                            <br />
                            <small style={{ color: "#64748b" }} dir="ltr">
                              {item.sku} · {item.productId}
                            </small>
                          </td>
                          <td>
                            <span className="admin-status blue" dir="ltr">
                              {item.sourceDomain}
                            </span>
                          </td>
                          <td>{fmtToman(item.supplierBasePrice)}</td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <input
                                type="number"
                                className="admin-settings-search"
                                style={{ width: 72, textAlign: "center", fontWeight: 800 }}
                                value={editPct}
                                onChange={(e) =>
                                  setEditingMarkups((prev) => ({
                                    ...prev,
                                    [item.productId]: Number(e.target.value) || 0,
                                  }))
                                }
                              />
                              <span>٪</span>
                              {typeof item.customMarkupPercent === "number" && (
                                <span className="admin-status">اختصاصی</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: "#1d4ed8" }}>{fmtToman(item.regularPrice)}</strong>
                          </td>
                          <td>
                            <span style={{ color: "#15803d", fontWeight: 700 }}>+{fmtToman(profitToman)}</span>
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="admin-button"
                                onClick={() => void saveProductCustomMarkup(item.productId)}
                              >
                                ثبت درصد سود
                              </button>
                              <button
                                type="button"
                                className="admin-button secondary"
                                onClick={() => void refreshSingleMappedProduct(item.productId, item.sourceDomain)}
                              >
                                استعلام آنی قیمت
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Bulk Price Operations Studio (`panel.go` 1:1) */}
        {activeTab === "bulk" && (
          <div>
            <div className="admin-local-fields">
              <label className="admin-local-field">
                <span className="admin-local-label">نوع عملیات تغییر قیمت دسته‌جمعی</span>
                <select
                  className="admin-settings-search"
                  value={bulkOp}
                  onChange={(e) => setBulkOp(e.target.value as typeof bulkOp)}
                >
                  <option value="percent_increase">افزایش درصدی قیمت‌ها (+%)</option>
                  <option value="percent_decrease">کاهش درصدی قیمت‌ها (-%)</option>
                  <option value="fixed_increase">افزایش مبلغ ثابت (تومان)</option>
                  <option value="fixed_decrease">کاهش مبلغ ثابت (تومان)</option>
                  <option value="set_fixed">تنظیم قیمت ثابت روی دامنه انتخابی</option>
                </select>
              </label>
              <label className="admin-local-field">
                <span className="admin-local-label">مقدار (درصد یا مبلغ به تومان)</span>
                <input
                  type="number"
                  className="admin-settings-search"
                  value={bulkVal}
                  onChange={(e) => setBulkVal(Number(e.target.value) || 0)}
                />
              </label>
              <label className="admin-local-field">
                <span className="admin-local-label">دامنه محصولات هدف</span>
                <select
                  className="admin-settings-search"
                  value={bulkSource}
                  onChange={(e) => setBulkSource(e.target.value)}
                >
                  <option value="all">تمامی محصولات کاتالوگ (همه منابع)</option>
                  <option value="cookma.ir">فقط محصولات کوکما (cookma.ir)</option>
                  <option value="mrkasket.com">فقط محصولات مسترکلاه (mrkasket.com)</option>
                  <option value="starcyclet.com">فقط محصولات استارسیکلت (starcyclet.com)</option>
                  <option value="gazzero.com">فقط محصولات گازرو (gazzero.com)</option>
                  <option value="kolahkasket.com">فقط محصولات کلاه کاسکت (kolahkasket.com)</option>
                </select>
              </label>
              <label className="admin-local-field" style={{ justifyContent: "center" }}>
                <span className="admin-local-label">گرد کردن قیمت نهایی</span>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, marginTop: 6 }}>
                  <input
                    type="checkbox"
                    checked={roundToThousand}
                    onChange={(e) => setRoundToThousand(e.target.checked)}
                  />
                  <span>گرد کردن خودکار به نزدیک‌ترین ضریب ۱٬۰۰۰ تومان</span>
                </label>
              </label>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button type="button" className="admin-button" onClick={() => void executeBulkPriceOperation()}>
                <Calculator aria-hidden="true" /> اجرای فوری تغییر قیمت دسته‌جمعی و ثبت در لاگ ممیزی
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: Live Scrapers & Competitor Discovery */}
        {activeTab === "scrapers" && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
              <button type="button" className="admin-button" onClick={() => void runScrapeAllSitesNow()}>
                <Play aria-hidden="true" /> اجرای کامل اسکرپرهای کوکما + ۴ سایت رقیب + منابع جایگزین (آریاسیکلت/فاموسیکلت)
              </button>
              <button type="button" className="admin-button secondary" onClick={() => void loadNewOtherProductsPreview()}>
                <FileText aria-hidden="true" /> کشف کالاهای جدید ۴ سایت رقیب (other_new_products.go)
              </button>
              <button type="button" className="admin-button secondary" onClick={() => void checkAhuraStatus()}>
                <Activity aria-hidden="true" /> استعلام وضعیت زنده Worker و لاگ تغییرات قیمت
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: XLSX / CSV Workbook Importer & Per-Excel-Name درصد سود Chooser (`xlsx.go`) */}
        {activeTab === "workbook" && (
          <div>
            <ImportPreview />
          </div>
        )}

        {/* TAB 6: Diagnostics, Excel List Grouping & CSV Export */}
        {activeTab === "diagnostics" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button type="button" className="admin-button" onClick={() => void loadAhuraDiagnostics()}>
              <ShieldCheck aria-hidden="true" /> اجرای عیب‌یابی ۱۰ شاخص سلامت قیمت و گروه‌های اکسل (Levenshtein)
            </button>
            <button type="button" className="admin-button secondary" onClick={() => void exportPriceReportCsv()}>
              <Download aria-hidden="true" /> دانلود گزارش کامل قیمت و درصد سود (CSV با محافظت فرمول)
            </button>
          </div>
        )}

        <p className="admin-local-help" style={{ marginTop: 12, fontWeight: 700, color: "#1e3a8a" }}>
          {statusMsg}
        </p>

        {workerPayload && (
          <pre
            style={{
              marginTop: 10,
              padding: 12,
              borderRadius: 10,
              background: "#0f172a",
              color: "#e2e8f0",
              fontSize: 12,
              maxHeight: 320,
              overflowY: "auto",
              overflowX: "auto",
              direction: "ltr",
            }}
          >
            {JSON.stringify(workerPayload, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}

export function SystemWatchdogAndMuPluginsConsole() {
  const [statusMsg, setStatusMsg] = useState("آماده بررسی زنده سلامت سرویس‌ها و ممیزی ۱۵ ماژول MU-Plugin");
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);

  async function runWatchdogCheck() {
    setStatusMsg("در حال اجرای بررسی سلامت Watchdog در سرور راست");
    try {
      const res = await fetch(`${API_BASE}/api/v1/watchdog/check`);
      const data = await res.json();
      setPayload(data);
      setStatusMsg("گزارش کامل Watchdog دریافت شد");
    } catch {
      setStatusMsg("خطا در ارتباط با سرویس Watchdog");
    }
  }

  async function runMuPluginsAudit() {
    setStatusMsg("در حال دریافت وضعیت ۱۵ ماژول MU-Plugin پورت‌شده به راست");
    try {
      const res = await fetch(`${API_BASE}/api/v1/mu-plugins/audit`);
      const data = await res.json();
      setPayload(data);
      setStatusMsg("ممیزی کامل ماژول‌های MU-Plugin دریافت شد");
    } catch {
      setStatusMsg("خطا در دریافت گزارش MU-Plugins");
    }
  }

  async function flushSystemCache() {
    setStatusMsg("در حال پاکسازی کش کاتالوگ و بازسازی وضعیت");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/cache/flush`, { method: "POST" });
      const data = await res.json();
      setPayload(data);
      setStatusMsg("کش کاتالوگ و Redis با موفقیت پاکسازی شد");
    } catch {
      setStatusMsg("خطا در پاکسازی کش");
    }
  }

  async function testSmsAndStories() {
    setStatusMsg("در حال استعلام فهرست استوری‌های پارس‌کالا و درگاه‌های پیامک");
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/stories`);
      const data = await res.json();
      setPayload(data);
      setStatusMsg("اطلاعات استوری‌های فعال و سرویس پیامکی دریافت شد");
    } catch {
      setStatusMsg("خطا در دریافت فهرست استوری‌ها");
    }
  }

  return (
    <section className="admin-card" style={{ marginBottom: 15 }}>
      <header className="admin-card-head">
        <div>
          <h2>کنسول زنده پایش سلامت (Watchdog) و ماژول‌های هسته (MU-Plugins)</h2>
          <p>اجرای مستقیم تست سلامت زیرساخت و پاکسازی کش و بررسی ماژول‌های پورت‌شده به راست</p>
        </div>
        <span className="admin-status blue">متصل به Rust Core</span>
      </header>
      <div className="admin-card-body">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="admin-button" onClick={() => void runWatchdogCheck()}>
            <Activity aria-hidden="true" /> اجرای تست زنده Watchdog
          </button>
          <button type="button" className="admin-button secondary" onClick={() => void runMuPluginsAudit()}>
            <ShieldCheck aria-hidden="true" /> گزارش ۱۵ ماژول MU-Plugin
          </button>
          <button type="button" className="admin-button secondary" onClick={() => void flushSystemCache()}>
            <RefreshCw aria-hidden="true" /> پاکسازی آنی کش کاتالوگ و Redis
          </button>
          <button type="button" className="admin-button secondary" onClick={() => void testSmsAndStories()}>
            <Send aria-hidden="true" /> بررسی استوری‌ها و خبرنامه پیامکی
          </button>
        </div>
        <p className="admin-local-help" style={{ marginTop: 10 }}>{statusMsg}</p>
        {payload && (
          <pre
            style={{
              marginTop: 10,
              padding: 12,
              borderRadius: 10,
              background: "#0f172a",
              color: "#e2e8f0",
              fontSize: 12,
              overflowX: "auto",
              direction: "ltr",
            }}
          >
            {JSON.stringify(payload, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}
