// Author: @mabae / ahura
"use client";

// Tapin logistics console parcels, wallet, labels, tracking and settings.
// All calls go through the Rust API (/api/v1/admin/tapin/*) which holds the
// IP-locked Tapin token server-side; the browser never sees the credentials.

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  Package,
  Printer,
  RefreshCw,
  Settings2,
  Truck,
  Wallet,
  Wrench,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

type Json = Record<string, unknown>;

const faNum = (value: number | string) => new Intl.NumberFormat("fa-IR").format(Number(value) || 0);
const money = (toman: number) => faNum(toman) + " تومان";

async function tapinApi(path: string, init?: RequestInit): Promise<Json> {
  const res = await fetch(`${API_BASE}/api/v1/admin/tapin${path}`, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as Json;
  if (!res.ok) {
    const message = typeof data.message === "string" ? data.message : typeof data.error === "string" ? data.error : `خطای ${res.status}`;
    throw new Error(message);
  }
  // Most admin handlers wrap the payload as { ok, entries } unwrap it.
  if (data.entries && typeof data.entries === "object") return data.entries as Json;
  return data;
}

function openHtmlBlob(html: string) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const PARCEL_STATUS_OPTIONS: { value: number; label: string }[] = [
  { value: -1, label: "همه وضعیت‌ها" },
  { value: 0, label: "تحت بررسی" },
  { value: 1, label: "آماده به پرینت" },
  { value: 2, label: "آماده به ارسال" },
  { value: 5, label: "قبول شد" },
  { value: 7, label: "توزیع شد" },
  { value: 13, label: "وارد استان توزیع" },
  { value: 14, label: "تحویل نامه‌رسان" },
  { value: 10, label: "پیش برگشتی" },
  { value: 11, label: "برگشتی نهایی" },
  { value: 80, label: "حذف شده" },
];

type ParcelRow = {
  orderId: string;
  tapinUuid: string | null;
  tapinOrderId: number | null;
  barcode: string;
  status: number;
  statusLabel: string;
  lastError: string;
  lastSync: string | null;
  storeStatus: string;
  recipient: string;
  city: string;
  province: string;
};

type TabKey = "overview" | "parcels" | "wallet" | "settings" | "tools";

export default function TapinConsole() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const flash = useCallback((kind: "ok" | "err", text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 6000);
  }, []);

  return (
    <div>
      <div className="admin-heading-actions" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        {(
          [
            ["overview", "نمای کلی", Truck],
            ["parcels", "مرسوله‌ها", Package],
            ["wallet", "کیف پول و تراکنش‌ها", Wallet],
            ["settings", "تنظیمات اتصال", Settings2],
            ["tools", "ابزارها و گزارش‌ها", Wrench],
          ] as [TabKey, string, typeof Truck][]
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            className={"admin-button " + (tab === key ? "" : "secondary")}
            onClick={() => setTab(key)}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>
      {notice ? (
        <div className="admin-demo-notice" role="status" style={{ marginBottom: 12, borderColor: notice.kind === "err" ? "#fca5a5" : undefined }}>
          {notice.kind === "ok" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{notice.text}</span>
        </div>
      ) : null}
      {tab === "overview" ? <OverviewTab flash={flash} /> : null}
      {tab === "parcels" ? <ParcelsTab flash={flash} /> : null}
      {tab === "wallet" ? <WalletTab flash={flash} /> : null}
      {tab === "settings" ? <SettingsTab flash={flash} /> : null}
      {tab === "tools" ? <ToolsTab flash={flash} /> : null}
    </div>
  );
}

type FlashFn = (kind: "ok" | "err", text: string) => void;

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

function OverviewTab({ flash }: { flash: FlashFn }) {
  const [status, setStatus] = useState<Json | null>(null);
  const [busy, setBusy] = useState("");
  const [syncLimit, setSyncLimit] = useState("50");

  const load = useCallback(async () => {
    try {
      setStatus(await tapinApi("/status"));
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در خواندن وضعیت تاپین");
    }
  }, [flash]);

  useEffect(() => {
    void load();
  }, [load]);

  const shop = (status?.shop ?? null) as Json | null;
  const wallet = (status?.wallet ?? null) as Json | null;
  const settings = (status?.settings ?? null) as Json | null;
  const counts = (status?.parcelCounts ?? []) as { status: number; statusLabel: string; count: number }[];
  const creditRaw = wallet ? Number(wallet.credit ?? wallet.balance ?? wallet.amount ?? 0) : 0;
  const creditToman = Math.round(creditRaw / 10);

  async function runAction(key: string, fn: () => Promise<Json>, okText: (d: Json) => string) {
    setBusy(key);
    try {
      const data = await fn();
      flash("ok", okText(data));
      await load();
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در اجرای عملیات");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <div className="admin-audit-grid" style={{ marginBottom: 15 }}>
        <div className="admin-audit-stat">
          <strong>{status?.enabled ? "فعال" : "غیرفعال"}</strong>
          <span>اتصال به تاپین (shop_id: <span dir="ltr">{String(status?.shopId ?? " ")}</span>)</span>
        </div>
        <div className="admin-audit-stat">
          <strong>{status ? (wallet ? money(creditToman) : "در دسترس نیست") : "…"}</strong>
          <span>موجودی کیف پول تاپین</span>
        </div>
        <div className="admin-audit-stat">
          <strong>{shop ? String(shop.title ?? shop.name ?? "فروشگاه ثبت‌شده") : " "}</strong>
          <span>نام فروشگاه در تاپین</span>
        </div>
        <div className="admin-audit-stat">
          <strong>{settings?.autoRegister ? "روشن" : "خاموش"}</strong>
          <span>ثبت خودکار مرسوله پس از پرداخت</span>
        </div>
      </div>

      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head">
          <div>
            <h2>وضعیت مرسوله‌ها</h2>
            <p>شمارش مرسوله‌های ثبت‌شده در تاپین به تفکیک وضعیت پستی</p>
          </div>
          <button type="button" className="admin-button secondary" onClick={() => void load()}>
            <RefreshCw size={14} /> بروزرسانی
          </button>
        </header>
        <div className="admin-card-body">
          {counts.length === 0 ? (
            <div className="empty-state">هنوز مرسوله‌ای ثبت نشده است. پس از پرداخت سفارش‌ها، ثبت خودکار یا دستی از تب «مرسوله‌ها» انجام می‌شود.</div>
          ) : (
            <ul className="admin-field-list">
              {counts.map((item) => (
                <li key={item.status}>
                  <span>{item.statusLabel}</span>
                  <span>{faNum(item.count)} مرسوله</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>همگام‌سازی داده‌ها</h2>
            <p>استان‌ها/شهرها و محصولات فروشگاه را به سرویس تاپین منتقل کنید</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="admin-button secondary"
              disabled={busy !== ""}
              onClick={() =>
                void runAction("geo", () => tapinApi("/geo/sync", { method: "POST", body: "{}" }), (d) =>
                  `${faNum(Number(d.synced ?? 0))} شهر همگام‌سازی شد`,
                )
              }
            >
              <RefreshCw size={14} /> {busy === "geo" ? "در حال همگام‌سازی…" : "همگام‌سازی استان‌ها و شهرها"}
            </button>
            <label className="checkout-field" style={{ maxWidth: 180 }}>
              <span>تعداد محصول در هر نوبت</span>
              <input dir="ltr" value={syncLimit} onChange={(e) => setSyncLimit(e.target.value)} />
            </label>
            <button
              type="button"
              className="admin-button secondary"
              disabled={busy !== ""}
              onClick={() =>
                void runAction(
                  "products",
                  () => tapinApi("/products/sync", { method: "POST", body: JSON.stringify({ limit: Number(syncLimit) || 50 }) }),
                  (d) => `${faNum(Number(d.synced ?? 0))} محصول در تاپین ثبت/بروزرسانی شد`,
                )
              }
            >
              <Package size={14} /> {busy === "products" ? "در حال ارسال محصولات…" : "همگام‌سازی محصولات با تاپین"}
            </button>
          </div>
          <p style={{ fontSize: 12, color: "#667085", marginTop: 10, lineHeight: 1.9 }}>
            همگام‌سازی شهرها روزانه به‌صورت خودکار اجرا می‌شود. وزن هر محصول از تب «تنظیمات» و جدول وزن‌ها خوانده می‌شود؛
            در صورت نبود وزن، وزن پیش‌فرض اعمال می‌گردد.
          </p>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Parcels
// ---------------------------------------------------------------------------

function ParcelsTab({ flash }: { flash: FlashFn }) {
  const [rows, setRows] = useState<ParcelRow[]>([]);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [busyRow, setBusyRow] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<Json | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), count: "20" });
      if (statusFilter >= 0) params.set("status", String(statusFilter));
      const data = await tapinApi(`/parcels?${params.toString()}`);
      setRows((data.list ?? []) as ParcelRow[]);
      setSelected(new Set());
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در خواندن مرسوله‌ها");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, flash]);

  useEffect(() => {
    void load();
  }, [load]);

  async function rowAction(orderId: string, key: string, fn: () => Promise<unknown>, okText: string) {
    setBusyRow(orderId + key);
    try {
      await fn();
      flash("ok", okText);
      await load();
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در اجرای عملیات");
    } finally {
      setBusyRow("");
    }
  }

  async function openDocument(orderId: string, kind: "label" | "invoice") {
    setBusyRow(orderId + kind);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/tapin/parcels/${encodeURIComponent(orderId)}/${kind}`, { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as Json;
        throw new Error(typeof data.message === "string" ? data.message : `خطای ${res.status}`);
      }
      openHtmlBlob(await res.text());
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در دریافت سند");
    } finally {
      setBusyRow("");
    }
  }

  async function bulkDocuments(kind: "labels" | "invoices") {
    const chosen = rows.filter((r) => selected.has(r.orderId));
    if (chosen.length === 0) {
      flash("err", "ابتدا مرسوله‌های موردنظر را انتخاب کنید");
      return;
    }
    setBusyRow("bulk" + kind);
    try {
      const body =
        kind === "labels"
          ? { orders: chosen.map((r) => r.tapinUuid).filter(Boolean) }
          : { orders_id: chosen.map((r) => r.tapinOrderId).filter((v) => v != null) };
      const res = await fetch(`${API_BASE}/api/v1/admin/tapin/${kind}/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as Json;
        throw new Error(typeof data.message === "string" ? data.message : `خطای ${res.status}`);
      }
      openHtmlBlob(await res.text());
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در دریافت سند گروهی");
    } finally {
      setBusyRow("");
    }
  }

  async function showDetail(orderId: string) {
    setBusyRow(orderId + "detail");
    try {
      setDetail(await tapinApi(`/parcels/${encodeURIComponent(orderId)}`));
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در خواندن جزئیات");
    } finally {
      setBusyRow("");
    }
  }

  function toggleSelect(orderId: string) {
    setSelected((curr) => {
      const next = new Set(curr);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }

  return (
    <div>
      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>مرسوله‌های تاپین</h2>
            <p>ثبت، پرینت لیبل و فاکتور، تغییر وضعیت و رهگیری مرسوله‌های پستی</p>
          </div>
          <div className="admin-heading-actions">
            <select
              className="admin-input"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(Number(e.target.value));
                setPage(1);
              }}
            >
              {PARCEL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button type="button" className="admin-button secondary" onClick={() => void load()} disabled={loading}>
              <RefreshCw size={14} /> {loading ? "…" : "بروزرسانی"}
            </button>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ marginBottom: 10 }}>
            <button type="button" className="admin-button secondary" disabled={busyRow !== ""} onClick={() => void bulkDocuments("labels")}>
              <Printer size={14} /> لیبل گروهی ({faNum(selected.size)})
            </button>
            <button type="button" className="admin-button secondary" disabled={busyRow !== ""} onClick={() => void bulkDocuments("invoices")}>
              <FileText size={14} /> فاکتور گروهی ({faNum(selected.size)})
            </button>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th></th>
                  <th>سفارش</th>
                  <th>گیرنده / مقصد</th>
                  <th>بارکد پستی</th>
                  <th>وضعیت تاپین</th>
                  <th>وضعیت فروشگاه</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">مرسوله‌ای یافت نشد.</div>
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.orderId}>
                      <td>
                        <input type="checkbox" checked={selected.has(row.orderId)} onChange={() => toggleSelect(row.orderId)} />
                      </td>
                      <td>
                        <span className="admin-order-id" dir="ltr">{row.orderId}</span>
                        {row.lastError ? (
                          <div style={{ color: "#b42318", fontSize: 11, maxWidth: 220 }}>{row.lastError}</div>
                        ) : null}
                      </td>
                      <td>
                        {row.recipient || " "}
                        <div style={{ fontSize: 11, color: "#667085" }}>{[row.province, row.city].filter(Boolean).join("، ")}</div>
                      </td>
                      <td dir="ltr" style={{ fontFamily: "monospace", fontSize: 12 }}>{row.barcode || " "}</td>
                      <td>
                        <span className={"admin-status " + (row.status === 7 ? "blue" : "")}>{row.statusLabel}</span>
                      </td>
                      <td>{row.storeStatus}</td>
                      <td>
                        <div className="admin-heading-actions" style={{ gap: 4, flexWrap: "wrap" }}>
                          {!row.tapinUuid ? (
                            <button
                              type="button"
                              className="admin-button secondary"
                              disabled={busyRow !== ""}
                              onClick={() =>
                                void rowAction(
                                  row.orderId,
                                  "register",
                                  () => tapinApi(`/parcels/${encodeURIComponent(row.orderId)}/register`, { method: "POST", body: "{}" }),
                                  "مرسوله در تاپین ثبت شد",
                                )
                              }
                            >
                              <Truck size={13} /> ثبت در تاپین
                            </button>
                          ) : (
                            <>
                              <button type="button" className="admin-button secondary" disabled={busyRow !== ""} onClick={() => void openDocument(row.orderId, "label")}>
                                <Printer size={13} /> لیبل
                              </button>
                              <button type="button" className="admin-button secondary" disabled={busyRow !== ""} onClick={() => void openDocument(row.orderId, "invoice")}>
                                <FileText size={13} /> فاکتور
                              </button>
                            </>
                          )}
                          <button type="button" className="admin-button secondary" disabled={busyRow !== ""} onClick={() => void showDetail(row.orderId)}>
                            جزئیات
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="admin-heading-actions" style={{ marginTop: 10 }}>
            <button type="button" className="admin-button secondary" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              صفحه قبل
            </button>
            <span style={{ fontSize: 13 }}>صفحه {faNum(page)}</span>
            <button type="button" className="admin-button secondary" disabled={rows.length < 20 || loading} onClick={() => setPage((p) => p + 1)}>
              صفحه بعد
            </button>
          </div>
        </div>
      </section>

      {detail ? (
        <section className="admin-card" style={{ marginTop: 15 }}>
          <header className="admin-card-head">
            <div>
              <h2>جزئیات مرسوله {String(detail.orderId ?? "")}</h2>
              <p>پاسخ زنده سرویس تاپین و آخرین وضعیت ثبت‌شده</p>
            </div>
            <button type="button" className="admin-button secondary" onClick={() => setDetail(null)}>بستن</button>
          </header>
          <div className="admin-card-body">
            <pre style={{ direction: "ltr", textAlign: "left", fontSize: 11, overflow: "auto", maxHeight: 420, background: "#f8fafc", padding: 12, borderRadius: 10 }}>
              {JSON.stringify(detail, null, 2)}
            </pre>
          </div>
        </section>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

function WalletTab({ flash }: { flash: FlashFn }) {
  const [credit, setCredit] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Json[]>([]);
  const [chargeAmount, setChargeAmount] = useState("500000");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const wallet = await tapinApi("/wallet");
      setCredit(Math.round(Number(wallet.credit ?? wallet.balance ?? wallet.amount ?? 0) / 10));
    } catch {
      setCredit(null);
    }
    try {
      const data = await tapinApi("/transactions?page=1&count=20");
      const list = (data.list ?? data.entries ?? []) as Json[];
      setTransactions(Array.isArray(list) ? list : []);
    } catch {
      setTransactions([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function charge() {
    const amount = Number(chargeAmount);
    if (!Number.isFinite(amount) || amount < 10_000 || amount > 2_000_000) {
      flash("err", "مبلغ شارژ باید بین ۱۰٬۰۰۰ تا ۲٬۰۰۰٬۰۰۰ تومان باشد");
      return;
    }
    setBusy(true);
    try {
      const data = await tapinApi("/wallet/charge", {
        method: "POST",
        body: JSON.stringify({ priceToman: amount, redirectPage: window.location.href }),
      });
      const url = [data.url, data.link, data.redirect, data.gateway_url, data.payment_url].find(
        (v) => typeof v === "string" && v.startsWith("http"),
      ) as string | undefined;
      if (url) {
        flash("ok", "در حال انتقال به درگاه بانکی برای شارژ کیف پول…");
        window.location.href = url;
      } else {
        flash("ok", "درخواست شارژ ثبت شد؛ پاسخ درگاه را در ادامه بررسی کنید");
        await load();
      }
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در ایجاد درخواست شارژ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="admin-audit-grid" style={{ marginBottom: 15 }}>
        <div className="admin-audit-stat">
          <strong>{credit == null ? "در دسترس نیست" : money(credit)}</strong>
          <span>موجودی فعلی کیف پول تاپین</span>
        </div>
      </div>
      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head">
          <div>
            <h2>شارژ کیف پول</h2>
            <p>پرداخت از طریق درگاه بانکی تاپین؛ هزینه ارسال مرسوله‌ها از این اعتبار کسر می‌شود</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <label className="checkout-field" style={{ maxWidth: 240 }}>
              <span>مبلغ شارژ (تومان)</span>
              <input dir="ltr" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)} />
            </label>
            <button type="button" className="admin-button" disabled={busy} onClick={() => void charge()}>
              <CreditCard size={15} /> {busy ? "در حال ایجاد درخواست…" : "پرداخت و شارژ کیف پول"}
            </button>
            <button type="button" className="admin-button secondary" onClick={() => void load()}>
              <RefreshCw size={14} /> بروزرسانی موجودی
            </button>
          </div>
        </div>
      </section>
      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>تراکنش‌های افزایش اعتبار</h2>
            <p>آخرین شارژهای آنلاین کیف پول</p>
          </div>
        </header>
        <div className="admin-card-body">
          {transactions.length === 0 ? (
            <div className="empty-state">تراکنشی ثبت نشده یا سرویس تاپین در دسترس نیست.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>شناسه</th>
                    <th>مبلغ (تومان)</th>
                    <th>وضعیت</th>
                    <th>تاریخ</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx, idx) => (
                    <tr key={String(tx.id ?? tx.transaction_id ?? idx)}>
                      <td dir="ltr" style={{ fontFamily: "monospace", fontSize: 11 }}>{String(tx.id ?? tx.transaction_id ?? " ")}</td>
                      <td>{faNum(Math.round(Number(tx.price ?? tx.amount ?? 0) / 10))}</td>
                      <td>{String(tx.status_description ?? tx.status_label ?? tx.status ?? " ")}</td>
                      <td dir="ltr" style={{ fontSize: 12 }}>{String(tx.create_at ?? tx.created_at ?? tx.date ?? " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function SettingsTab({ flash }: { flash: FlashFn }) {
  const [autoRegister, setAutoRegister] = useState(true);
  const [registerType, setRegisterType] = useState(1);
  const [packageWeight, setPackageWeight] = useState("200");
  const [defaultWeight, setDefaultWeight] = useState("500");
  const [employeeCode, setEmployeeCode] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [weightProduct, setWeightProduct] = useState("");
  const [weightGrams, setWeightGrams] = useState("500");

  useEffect(() => {
    (async () => {
      try {
        const data = await tapinApi("/settings");
        setAutoRegister(Boolean(data.autoRegister ?? true));
        setRegisterType(Number(data.registerType ?? 1));
        setPackageWeight(String(data.packageWeightGrams ?? 200));
        setDefaultWeight(String(data.defaultWeightGrams ?? 500));
        setEmployeeCode(String(data.employeeCode ?? ""));
      } catch {
        // keep defaults
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  async function save() {
    setBusy(true);
    try {
      await tapinApi("/settings", {
        method: "POST",
        body: JSON.stringify({
          autoRegister,
          registerType,
          packageWeightGrams: Number(packageWeight) || 200,
          defaultWeightGrams: Number(defaultWeight) || 500,
          employeeCode: employeeCode.trim(),
        }),
      });
      flash("ok", "تنظیمات تاپین ذخیره شد");
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در ذخیره تنظیمات");
    } finally {
      setBusy(false);
    }
  }

  async function saveWeight() {
    if (!weightProduct.trim()) {
      flash("err", "شناسه محصول را وارد کنید");
      return;
    }
    setBusy(true);
    try {
      await tapinApi("/weights", {
        method: "POST",
        body: JSON.stringify({ product_id: weightProduct.trim(), weight_grams: Number(weightGrams) || 500 }),
      });
      flash("ok", "وزن محصول ذخیره شد");
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در ذخیره وزن");
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) return <div className="empty-state">در حال خواندن تنظیمات…</div>;

  return (
    <div>
      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head">
          <div>
            <h2>تنظیمات ثبت مرسوله</h2>
            <p>این تنظیمات روی ثبت خودکار و دستی مرسوله‌ها اعمال می‌شوند</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="checkout-field-grid">
            <label className="checkout-field checkout-field-wide">
              <span>ثبت خودکار مرسوله پس از پرداخت موفق</span>
              <select value={autoRegister ? "1" : "0"} onChange={(e) => setAutoRegister(e.target.value === "1")}>
                <option value="1">روشن هر سفارش پرداخت‌شده خودکار در تاپین ثبت می‌شود</option>
                <option value="0">خاموش ثبت دستی از تب مرسوله‌ها</option>
              </select>
            </label>
            <label className="checkout-field">
              <span>حالت ثبت (register_type)</span>
              <select value={registerType} onChange={(e) => setRegisterType(Number(e.target.value))}>
                <option value={0}>تحت بررسی (بدون بارکد)</option>
                <option value={1}>آماده به پرینت (بارکد صادر می‌شود)</option>
                <option value={2}>آماده به ارسال (تحویل به پست ظرف ۲۴ ساعت)</option>
              </select>
            </label>
            <label className="checkout-field">
              <span>وزن بسته‌بندی هر مرسوله (گرم)</span>
              <input dir="ltr" value={packageWeight} onChange={(e) => setPackageWeight(e.target.value)} />
            </label>
            <label className="checkout-field">
              <span>وزن پیش‌فرض محصول بدون وزن (گرم)</span>
              <input dir="ltr" value={defaultWeight} onChange={(e) => setDefaultWeight(e.target.value)} />
            </label>
            <label className="checkout-field">
              <span>کد تحویل‌دهنده (employee_code اختیاری)</span>
              <input dir="ltr" value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} placeholder="کد کارمند تاپین" />
            </label>
          </div>
          <div className="admin-heading-actions" style={{ marginTop: 12 }}>
            <button type="button" className="admin-button" disabled={busy} onClick={() => void save()}>
              <Settings2 size={15} /> {busy ? "در حال ذخیره…" : "ذخیره تنظیمات"}
            </button>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>وزن اختصاصی محصول</h2>
            <p>وزن واقعی هر محصول (گرم) هزینه ارسال را دقیق می‌کند؛ شناسه محصول همان id کاتالوگ است</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <label className="checkout-field" style={{ maxWidth: 220 }}>
              <span>شناسه محصول</span>
              <input dir="ltr" value={weightProduct} onChange={(e) => setWeightProduct(e.target.value)} placeholder="مثلا 44130" />
            </label>
            <label className="checkout-field" style={{ maxWidth: 180 }}>
              <span>وزن (گرم)</span>
              <input dir="ltr" value={weightGrams} onChange={(e) => setWeightGrams(e.target.value)} />
            </label>
            <button type="button" className="admin-button secondary" disabled={busy} onClick={() => void saveWeight()}>
              ذخیره وزن
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tools & reports
// ---------------------------------------------------------------------------

function ToolsTab({ flash }: { flash: FlashFn }) {
  const [busy, setBusy] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [report, setReport] = useState<{ title: string; data: Json } | null>(null);

  async function loadReport(key: string, title: string, path: string) {
    setBusy(key);
    try {
      setReport({ title, data: await tapinApi(path) });
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در دریافت گزارش");
    } finally {
      setBusy("");
    }
  }

  async function barcodeSheet() {
    setBusy("barcode");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/tapin/barcode-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from_date: fromDate || undefined, to_date: toDate || undefined }),
        cache: "no-store",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as Json;
        throw new Error(typeof data.message === "string" ? data.message : `خطای ${res.status}`);
      }
      openHtmlBlob(await res.text());
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "خطا در دریافت برگه بارکد");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head">
          <div>
            <h2>برگه بارکد مرسوله‌های امروز</h2>
            <p>خروجی HTML قابل پرینت برای تحویل یکجا به اداره پست (تاریخ شمسی؛ خالی = امروز)</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <label className="checkout-field" style={{ maxWidth: 180 }}>
              <span>از تاریخ (مثلا 1405-08-28)</span>
              <input dir="ltr" value={fromDate} onChange={(e) => setFromDate(e.target.value)} placeholder="1405-08-28" />
            </label>
            <label className="checkout-field" style={{ maxWidth: 180 }}>
              <span>تا تاریخ</span>
              <input dir="ltr" value={toDate} onChange={(e) => setToDate(e.target.value)} placeholder="1405-08-28" />
            </label>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void barcodeSheet()}>
              <Printer size={14} /> {busy === "barcode" ? "در حال دریافت…" : "دریافت برگه بارکد"}
            </button>
          </div>
        </div>
      </section>

      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head">
          <div>
            <h2>گزارش‌های زنده تاپین</h2>
            <p>مشاهده مستقیم داده‌های سرویس تاپین</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div className="admin-heading-actions" style={{ flexWrap: "wrap" }}>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void loadReport("live", "مرسوله‌های ثبت‌شده در تاپین", "/orders-live?page=1&count=20")}>
              <Truck size={14} /> مرسوله‌های تاپین
            </button>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void loadReport("tasks", "وظایف گروهی (Tasks)", "/tasks?page=1&count=20")}>
              <Wrench size={14} /> وظایف گروهی
            </button>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void loadReport("boxes", "جعبه‌های بسته‌بندی", "/boxes")}>
              <Package size={14} /> جعبه‌ها
            </button>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void loadReport("customers", "مشتریان تاپین", "/customers?page=1&count=20")}>
              مشتری‌ها
            </button>
            <button type="button" className="admin-button secondary" disabled={busy !== ""} onClick={() => void loadReport("employees", "کارمندان تاپین", "/employees")}>
              کارمندان
            </button>
          </div>
        </div>
      </section>

      {report ? (
        <section className="admin-card">
          <header className="admin-card-head">
            <div>
              <h2>{report.title}</h2>
              <p>پاسخ خام سرویس تاپین</p>
            </div>
            <button type="button" className="admin-button secondary" onClick={() => setReport(null)}>بستن</button>
          </header>
          <div className="admin-card-body">
            <pre style={{ direction: "ltr", textAlign: "left", fontSize: 11, overflow: "auto", maxHeight: 460, background: "#f8fafc", padding: 12, borderRadius: 10 }}>
              {JSON.stringify(report.data, null, 2)}
            </pre>
          </div>
        </section>
      ) : null}
    </div>
  );
}