// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

type TierRow = { upTo: string; percent: string };
const SOURCES = [
  ["cookma", "کوکما"],
  ["other_sites", "سایت‌های همکار"],
  ["excel", "اکسل"],
] as const;
type SourceKey = (typeof SOURCES)[number][0];

export default function MarkupTiersPage() {
  const [source, setSource] = useState<SourceKey>("cookma");
  const [bySource, setBySource] = useState<Record<string, TierRow[]>>({});
  const [rows, setRows] = useState<TierRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const toRows = (arr: unknown): TierRow[] =>
    (Array.isArray(arr) ? arr : []).map((t: { upTo?: number | null; percent?: number }) => ({
      upTo: t.upTo == null ? "" : String(t.upTo), percent: String(t.percent ?? 0),
    }));

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/pricing/settings`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const bs = (data.settings?.markupTiersBySource || {}) as Record<string, unknown>;
      const map = { cookma: toRows(bs.cookma ?? data.settings?.markupTiers), other_sites: toRows(bs.other_sites), excel: toRows(bs.excel ?? data.settings?.markupTiers) };
      setBySource(map); setRows(map[source]);
    } catch { /* ignore */ }
  }, [source]);
  useEffect(() => { void load(); }, [load]);

  const switchSource = (next: SourceKey) => {
    setBySource((p) => ({ ...p, [source]: rows }));
    setSource(next); setRows(bySource[next] || []); setMsg("");
  };

  const persist = async (): Promise<boolean> => {
    const toTiers = (r: TierRow[]) => r.map((x) => ({ upTo: x.upTo.trim() === "" ? null : Number(x.upTo), percent: Number(x.percent) }));
    const all = { ...bySource, [source]: rows };
    const payload = { cookma: toTiers(all.cookma || []), other_sites: toTiers(all.other_sites || []), excel: toTiers(all.excel || []) };
    const res = await fetch(`${API_BASE}/api/v1/admin/pricing/settings`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markupTiersBySource: payload, markupTiers: payload.cookma }),
    });
    const data = await res.json();
    if (!res.ok) { setMsg(data?.error || "خطا در ذخیره"); return false; }
    const bs = (data.settings?.markupTiersBySource || {}) as Record<string, unknown>;
    const map = { cookma: toRows(bs.cookma), other_sites: toRows(bs.other_sites), excel: toRows(bs.excel) };
    setBySource(map); setRows(map[source]);
    return true;
  };

  const save = async () => { setBusy(true); setMsg(""); try { if (await persist()) setMsg("پله‌ها ذخیره شد."); } catch { setMsg("خطا در ذخیره"); } finally { setBusy(false); } };
  const apply = async () => {
    setBusy(true); setMsg("");
    try {
      if (!(await persist())) return;
      const res = await fetch(`${API_BASE}/api/v1/admin/pricing/apply-tiers`, { method: "POST" });
      const data = await res.json();
      setMsg(data?.message || (data?.ok ? "اعمال شد." : "خطا در اعمال"));
    } catch { setMsg("خطا در اعمال"); } finally { setBusy(false); }
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>پله‌های درصد سود بر اساس قیمت پایه</h2>
            <p>هر منبع (کوکما، سایت‌های همکار، اکسل) پله‌های مستقل خودش را دارد. ردیف آخر بدون سقف برای قیمت‌های بالاتر است. درصد سود دستی یک محصول حفظ می‌شود و پله‌ها آن را بازنویسی نمی‌کنند.</p>
          </div>
        </header>
        <div className="admin-card-body">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            {SOURCES.map(([key, label]) => (
              <button key={key} type="button" className={source === key ? "admin-button" : "admin-button secondary"} onClick={() => switchSource(key)}>{label}</button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rows.map((row, idx) => (
              <div key={idx} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>تا قیمت پایه (تومان)
                  <input type="number" min={0} style={{ width: 140 }} placeholder={idx === rows.length - 1 ? "بدون سقف" : ""} value={row.upTo} onChange={(e) => setRows((r) => r.map((x, i) => (i === idx ? { ...x, upTo: e.target.value } : x)))} />
                </label>
                <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>درصد سود ٪
                  <input type="number" min={0} max={500} style={{ width: 80 }} value={row.percent} onChange={(e) => setRows((r) => r.map((x, i) => (i === idx ? { ...x, percent: e.target.value } : x)))} />
                </label>
                <button type="button" className="admin-button secondary" onClick={() => setRows((r) => r.filter((_, i) => i !== idx))}>حذف ردیف</button>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button type="button" className="admin-button secondary" onClick={() => setRows((r) => [...r, { upTo: "", percent: "10" }])}>+ افزودن پله</button>
            <button type="button" className="admin-button secondary" disabled={busy} onClick={() => void save()}>{busy ? "..." : "ذخیره پله‌ها"}</button>
            <button type="button" className="admin-button" disabled={busy} onClick={() => void apply()}>{busy ? "در حال اعمال..." : "اعمال پله‌ها به همه محصولات (هر منبع)"}</button>
          </div>
          {msg && <p style={{ margin: "10px 0 0", fontSize: 13 }}>{msg}</p>}
        </div>
      </div>
    </div>
  );
}