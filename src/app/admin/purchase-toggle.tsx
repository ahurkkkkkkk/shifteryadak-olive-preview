"use client";
// Author: @mabae / ahura
// Store-wide purchase switch. When off, the API rejects new orders and new
// payment initiations, and the checkout page disables the submit button.
import { useCallback, useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

export default function PurchaseToggle() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/store/purchase-setting`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.purchasesEnabled === "boolean") {
        setEnabled(data.purchasesEnabled);
        setError("");
      } else {
        setError("خواندن وضعیت فروش ناموفق بود. دوباره تلاش کنید.");
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle() {
    if (enabled === null || saving) return;
    const next = !enabled;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/store/purchase-setting`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.message === "string" ? data.message : `خطای ${res.status}`);
      }
      setEnabled(typeof data.purchasesEnabled === "boolean" ? data.purchasesEnabled : next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره تنظیمات ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  const statusText =
    enabled === null
      ? "در حال خواندن وضعیت..."
      : enabled
        ? "فروش فعال است: مشتریان می‌توانند سفارش ثبت و پرداخت کنند"
        : "فروش غیرفعال است: هیچ سفارش جدیدی ثبت نمی‌شود";

  return (
    <section className="admin-card" style={{ marginBottom: 15 }}>
      <header className="admin-card-head">
        <div>
          <h2>وضعیت فروش فروشگاه (روشن / خاموش)</h2>
          <p>با خاموش کردن این گزینه، ثبت سفارش و پرداخت برای همه مشتریان متوقف می‌شود</p>
        </div>
      </header>
      <div className="admin-card-body">
        <div className="admin-system-row" style={{ alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div>
            {statusText}
            <span>
              این تنظیم بلافاصله اعمال می‌شود: صفحه تسویه‌حساب غیرفعال شده و سرور هیچ سفارش جدیدی نمی‌پذیرد.
              سفارش‌های پرداخت‌شده قبلی همچنان پردازش و رهگیری می‌شوند.
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <strong style={{ color: enabled ? "#15803d" : "#b91c1c", fontSize: 13 }}>
              {enabled === null ? "..." : enabled ? "روشن" : "خاموش"}
            </strong>
            <button
              type="button"
              role="switch"
              aria-checked={enabled === true}
              aria-label="تغییر وضعیت فروش فروشگاه"
              onClick={toggle}
              disabled={enabled === null || saving}
              style={{
                width: 58,
                height: 30,
                borderRadius: 15,
                border: "none",
                cursor: enabled === null || saving ? "wait" : "pointer",
                position: "relative",
                background: enabled ? "#16a34a" : "#94a3b8",
                transition: "background .2s",
                flexShrink: 0,
                padding: 0,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: 3,
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: "#fff",
                  transition: "left .2s",
                  left: enabled ? 31 : 3,
                }}
              />
            </button>
          </div>
        </div>
        {saving ? <p style={{ margin: "10px 0 0", fontSize: 13 }}>در حال ذخیره...</p> : null}
        {error ? (
          <p className="admin-demo-notice" role="alert" style={{ marginTop: 10 }}>
            {error}{" "}
            <button type="button" className="admin-button secondary" onClick={load} style={{ marginRight: 8 }}>
              تلاش دوباره
            </button>
          </p>
        ) : null}
      </div>
    </section>
  );
}