// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useState } from "react";
import { Star, Check, X, Trash2, ThumbsUp, ThumbsDown } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";
const faNum = (v: number | string) => new Intl.NumberFormat("fa-IR").format(Number(v) || 0);

type Review = {
  id: string;
  productId: string;
  productName: string;
  author: string;
  title: string;
  body: string;
  rating: number;
  pros: string[];
  cons: string[];
  recommended: boolean | null;
  status: string;
  createdAt: string;
};

const STATUS_LABEL: Record<string, string> = {
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  spam: "هرزنامه",
};

function Stars({ value }: { value: number }) {
  return (
    <span style={{ display: "inline-flex", gap: "1px", direction: "ltr" }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={14} fill={i <= value ? "#f59e0b" : "none"} color={i <= value ? "#f59e0b" : "#cbd5e1"} />
      ))}
    </span>
  );
}

export default function ReviewsModeration() {
  const [items, setItems] = useState<Review[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/reviews?status=${encodeURIComponent(status)}`, { cache: "no-store" });
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
      setPendingCount(Number(data.pendingCount) || 0);
    } catch {
      setMsg("خطا در بارگذاری دیدگاه‌ها");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const moderate = async (id: string, newStatus: string) => {
    setBusyId(id);
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `خطای ${res.status}`);
      setMsg(newStatus === "approved" ? "دیدگاه تایید شد و در صفحه محصول نمایش داده می‌شود." : "وضعیت دیدگاه تغییر کرد.");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "خطا در تغییر وضعیت");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("این دیدگاه برای همیشه حذف شود؟")) return;
    setBusyId(id);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/reviews/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`خطای ${res.status}`);
      setMsg("دیدگاه حذف شد.");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "خطا در حذف");
    } finally {
      setBusyId(null);
    }
  };

  const btn = (bg: string, color: string): React.CSSProperties => ({
    display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.35rem 0.7rem",
    borderRadius: "9px", border: "none", cursor: "pointer", background: bg, color, fontWeight: 700, fontSize: "0.8rem",
  });

  return (
    <div className="admin-card-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
        {["pending", "approved", "rejected", "spam", "all"].map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)}
            style={{ padding: "0.4rem 0.9rem", borderRadius: "999px", border: "1px solid", cursor: "pointer", fontWeight: 700, fontSize: "0.83rem",
              borderColor: status === s ? "#1d4ed8" : "#dbe4ef", background: status === s ? "#1d4ed8" : "#fff", color: status === s ? "#fff" : "#475569" }}>
            {s === "all" ? "همه" : STATUS_LABEL[s]}
            {s === "pending" && pendingCount > 0 ? ` (${faNum(pendingCount)})` : ""}
          </button>
        ))}
        <button type="button" className="admin-button secondary" onClick={() => void load()}>بروزرسانی</button>
      </div>

      {msg && <p style={{ margin: 0, fontSize: "0.88rem", fontWeight: 700, color: "#0f172a" }}>{msg}</p>}

      {loading ? (
        <p style={{ color: "#64748b" }}>در حال بارگذاری...</p>
      ) : items.length === 0 ? (
        <p style={{ color: "#64748b" }}>دیدگاهی در این وضعیت وجود ندارد.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          {items.map((r) => (
            <article key={r.id} style={{ border: "1px solid #e2e8f0", borderRadius: "14px", padding: "1rem", background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                    <strong style={{ color: "#0f172a" }}>{r.author || "کاربر"}</strong>
                    <Stars value={r.rating} />
                    <span style={{ fontSize: "0.75rem", padding: "0.15rem 0.55rem", borderRadius: "999px", fontWeight: 700,
                      background: r.status === "approved" ? "#dcfce7" : r.status === "pending" ? "#fef9c3" : "#fee2e2",
                      color: r.status === "approved" ? "#16a34a" : r.status === "pending" ? "#a16207" : "#dc2626" }}>
                      {STATUS_LABEL[r.status] || r.status}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "0.3rem" }}>
                    محصول: <strong style={{ color: "#334155" }}>{r.productName || r.productId}</strong>
                    {r.createdAt ? ` · ${r.createdAt.slice(0, 10)}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {r.status !== "approved" && (
                    <button type="button" disabled={busyId === r.id} onClick={() => void moderate(r.id, "approved")} style={btn("#16a34a", "#fff")}>
                      <Check size={14} /> تایید
                    </button>
                  )}
                  {r.status !== "rejected" && (
                    <button type="button" disabled={busyId === r.id} onClick={() => void moderate(r.id, "rejected")} style={btn("#f1f5f9", "#475569")}>
                      <X size={14} /> رد
                    </button>
                  )}
                  {r.status !== "spam" && (
                    <button type="button" disabled={busyId === r.id} onClick={() => void moderate(r.id, "spam")} style={btn("#fef3c7", "#a16207")}>
                      هرزنامه
                    </button>
                  )}
                  <button type="button" disabled={busyId === r.id} onClick={() => void remove(r.id)} style={btn("#fee2e2", "#dc2626")}>
                    <Trash2 size={14} /> حذف
                  </button>
                </div>
              </div>
              {r.title && <div style={{ fontWeight: 800, color: "#0f172a", margin: "0.6rem 0 0.2rem" }}>{r.title}</div>}
              <p style={{ color: "#334155", fontSize: "0.9rem", lineHeight: 1.9, margin: "0.3rem 0", whiteSpace: "pre-line" }}>{r.body}</p>
              {(r.pros?.length > 0 || r.cons?.length > 0) && (
                <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", marginTop: "0.4rem", fontSize: "0.83rem" }}>
                  {r.pros?.length > 0 && (
                    <div style={{ color: "#16a34a" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontWeight: 700 }}><ThumbsUp size={13} /> قوت:</span> {r.pros.join("، ")}
                    </div>
                  )}
                  {r.cons?.length > 0 && (
                    <div style={{ color: "#dc2626" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontWeight: 700 }}><ThumbsDown size={13} /> ضعف:</span> {r.cons.join("، ")}
                    </div>
                  )}
                </div>
              )}
              {r.recommended === true && <div style={{ color: "#16a34a", fontSize: "0.82rem", fontWeight: 700, marginTop: "0.4rem" }}>خرید را پیشنهاد کرده است</div>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}