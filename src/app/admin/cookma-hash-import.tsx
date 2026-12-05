// Author: @mabae / ahura
"use client";

import { useState } from "react";
import { toPersianDigits } from "@/lib/persian-format";

const API_BASE = process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

export default function CookmaHashImportPage() {
  const [hashText, setHashText] = useState("");
  const [hashMarkup, setHashMarkup] = useState("40");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const apply = async (fileText?: string) => {
    const source = (fileText ?? "") + "\n" + hashText;
    const hashes = Array.from(new Set((source.match(/[0-9a-fA-F]{32}/g) || []).map((h) => h.toLowerCase())));
    const markup = Number(hashMarkup);
    if (hashes.length === 0) { setResult("هیچ هش معتبری (۳۲ کاراکتر) پیدا نشد."); return; }
    if (!Number.isFinite(markup) || markup < 0 || markup > 500) { setResult("درصد سود باید بین ۰ تا ۵۰۰ باشد."); return; }
    setBusy(true); setResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/products/import-hashes`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hashes, markupPercent: markup }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setResult(data?.message || "خطا در اعمال لیست هش."); return; }
      setResult(`${toPersianDigits(String(data.updated ?? 0))} محصول با درصد سود ${toPersianDigits(String(markup))}٪ تنظیم شد (از ${toPersianDigits(String(data.requested ?? 0))} هش، ${toPersianDigits(String(data.notFound?.length ?? 0))} هش یافت نشد).`);
    } catch { setResult("خطا در ارتباط با سرور."); } finally { setBusy(false); }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>لیست هش کوکما با درصد سود اختصاصی</h2>
            <p>هش‌های کوکما را وارد کنید (هر خط یک هش یا فایل CSV). محصولات مطابق این هش‌ها درصد سود اختصاصی می‌گیرند و اسکرپر قیمت پایه‌شان را به‌روز می‌کند.</p>
          </div>
        </header>
        <div className="admin-card-body">
          <textarea rows={8} style={{ width: "100%" }} placeholder="هر خط یک هش ۳۲ کاراکتری" value={hashText} onChange={(e) => setHashText(e.target.value)} />
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
              درصد سود ٪
              <input type="number" min={0} max={500} style={{ width: 80 }} value={hashMarkup} onChange={(e) => setHashMarkup(e.target.value)} />
            </label>
            <input type="file" accept=".csv,.txt" onChange={(e) => {
              const f = e.target.files?.[0]; if (!f) return;
              const reader = new FileReader(); reader.onload = () => void apply(String(reader.result ?? "")); reader.readAsText(f);
            }} />
            <button type="button" className="admin-button" disabled={busy} onClick={() => void apply()}>{busy ? "در حال اعمال..." : "اعمال لیست هش"}</button>
          </div>
          {result && <p style={{ margin: "10px 0 0", fontSize: 13 }}>{result}</p>}
        </div>
      </div>
    </div>
  );
}