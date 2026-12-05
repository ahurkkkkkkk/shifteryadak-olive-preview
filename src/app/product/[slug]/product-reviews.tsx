// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useState } from "react";
import { Star, ThumbsUp, ThumbsDown, CheckCircle2 } from "lucide-react";

type Review = {
  id: string;
  author: string;
  title: string;
  body: string;
  rating: number;
  pros: string[];
  cons: string[];
  recommended: boolean | null;
  createdAt: string;
};

type Aggregate = { count: number; average: number; distribution: Record<string, number> };

const fa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span style={{ display: "inline-flex", gap: "2px", direction: "ltr" }} aria-label={`امتیاز ${value} از ۵`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= Math.round(value) ? "#f59e0b" : "none"}
          color={i <= Math.round(value) ? "#f59e0b" : "#cbd5e1"}
        />
      ))}
    </span>
  );
}

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default function ProductReviews({ productSlug }: { productSlug: string }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [aggregate, setAggregate] = useState<Aggregate>({ count: 0, average: 0, distribution: {} });
  const [loading, setLoading] = useState(true);

  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [recommended, setRecommended] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/local/reviews?product=${encodeURIComponent(productSlug)}`, { cache: "no-store" });
      const data = await res.json();
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      if (data.aggregate) setAggregate(data.aggregate);
    } catch {
      // reviews are optional; ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [productSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    setMsg(null);
    if (!author.trim()) {
      setMsg({ ok: false, text: "لطفا نام خود را وارد کنید." });
      return;
    }
    if (rating < 1) {
      setMsg({ ok: false, text: "لطفا امتیاز (۱ تا ۵ ستاره) را انتخاب کنید." });
      return;
    }
    if (body.trim().length < 3) {
      setMsg({ ok: false, text: "لطفا متن دیدگاه را بنویسید." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/local/reviews?product=${encodeURIComponent(productSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: author.trim(),
          rating,
          title: title.trim(),
          body: body.trim(),
          pros: pros.split("\n").map((s) => s.trim()).filter(Boolean),
          cons: cons.split("\n").map((s) => s.trim()).filter(Boolean),
          recommended,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setMsg({ ok: true, text: data.message || "دیدگاه شما ثبت شد و پس از تایید نمایش داده می‌شود." });
        setRating(0); setTitle(""); setBody(""); setPros(""); setCons(""); setRecommended(null);
      } else {
        setMsg({ ok: false, text: data.message || data.error || "ثبت دیدگاه ناموفق بود." });
      }
    } catch {
      setMsg({ ok: false, text: "خطا در ارتباط با سرور." });
    } finally {
      setBusy(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "0.55rem 0.7rem", border: "1px solid #dfe4d5",
    borderRadius: "10px", fontSize: "0.9rem", background: "#fff", color: "#1d2518",
  };

  return (
    <section className="shifter-pdp-description" aria-labelledby="shifter-reviews-title" style={{ marginTop: "2rem" }}>
      <h2 id="shifter-reviews-title">دیدگاه‌ها و امتیاز کاربران</h2>

      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", alignItems: "center", margin: "0.75rem 0 1.25rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <strong style={{ fontSize: "2rem", fontWeight: 900, color: "#1d2518" }}>
            {aggregate.count > 0 ? fa(Math.round(aggregate.average * 10) / 10) : "۰"}
          </strong>
          <div>
            <Stars value={aggregate.average} size={18} />
            <div style={{ fontSize: "0.8rem", color: "#5b6554" }}>{fa(aggregate.count)} دیدگاه ثبت‌شده</div>
          </div>
        </div>
        {aggregate.count > 0 && (
          <div style={{ flex: 1, minWidth: "200px", maxWidth: "320px" }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const n = aggregate.distribution[String(star)] || 0;
              const pct = aggregate.count > 0 ? (n / aggregate.count) * 100 : 0;
              return (
                <div key={star} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", color: "#5b6554" }}>
                  <span style={{ width: "28px" }}>{fa(star)} ★</span>
                  <div style={{ flex: 1, height: "7px", background: "#eef2f7", borderRadius: "999px", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: "#f59e0b" }} />
                  </div>
                  <span style={{ width: "24px" }}>{fa(n)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {loading ? (
        <p style={{ color: "#5b6554", fontSize: "0.9rem" }}>در حال بارگذاری دیدگاه‌ها...</p>
      ) : reviews.length === 0 ? (
        <p style={{ color: "#5b6554", fontSize: "0.9rem" }}>هنوز دیدگاهی برای این محصول ثبت نشده است. اولین نفر باشید.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {reviews.map((r) => (
            <article key={r.id} style={{ border: "1px solid #e2e8f0", borderRadius: "14px", padding: "1rem", background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <strong style={{ color: "#1d2518", fontSize: "0.95rem" }}>{r.author || "کاربر"}</strong>
                  <Stars value={r.rating} />
                </div>
                <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>{formatDate(r.createdAt)}</span>
              </div>
              {r.title && <div style={{ fontWeight: 800, color: "#1d2518", margin: "0.5rem 0 0.25rem" }}>{r.title}</div>}
              <p style={{ color: "#334155", fontSize: "0.9rem", lineHeight: 1.9, margin: "0.25rem 0", whiteSpace: "pre-line" }}>{r.body}</p>
              {(r.pros?.length > 0 || r.cons?.length > 0) && (
                <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                  {r.pros?.length > 0 && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#16a34a", fontSize: "0.82rem", fontWeight: 700 }}>
                        <ThumbsUp size={14} /> نقاط قوت
                      </div>
                      <ul style={{ margin: "0.25rem 0 0", paddingInlineStart: "1.1rem", color: "#334155", fontSize: "0.85rem" }}>
                        {r.pros.map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                    </div>
                  )}
                  {r.cons?.length > 0 && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", color: "#dc2626", fontSize: "0.82rem", fontWeight: 700 }}>
                        <ThumbsDown size={14} /> نقاط ضعف
                      </div>
                      <ul style={{ margin: "0.25rem 0 0", paddingInlineStart: "1.1rem", color: "#334155", fontSize: "0.85rem" }}>
                        {r.cons.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              {r.recommended === true && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", marginTop: "0.6rem", color: "#16a34a", fontSize: "0.82rem", fontWeight: 700 }}>
                  <CheckCircle2 size={15} /> خرید این محصول را پیشنهاد می‌کنم
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <div style={{ marginTop: "1.75rem", border: "1px solid #e2e8f0", borderRadius: "14px", padding: "1.25rem", background: "#f8fafc" }}>
        <h3 style={{ margin: "0 0 0.75rem", fontSize: "1.05rem", fontWeight: 800, color: "#1d2518" }}>ثبت دیدگاه شما</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "180px" }}>
              <label style={{ fontSize: "0.82rem", color: "#5b6554", display: "block", marginBottom: "0.3rem" }}>نام شما *</label>
              <input style={inputStyle} value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={80} placeholder="نام یا نام مستعار" />
            </div>
            <div style={{ flex: 1, minWidth: "180px" }}>
              <label style={{ fontSize: "0.82rem", color: "#5b6554", display: "block", marginBottom: "0.3rem" }}>عنوان دیدگاه</label>
              <input style={inputStyle} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder="یک عنوان کوتاه" />
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", color: "#5b6554", display: "block", marginBottom: "0.3rem" }}>امتیاز شما *</label>
            <span style={{ display: "inline-flex", gap: "4px", direction: "ltr" }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setRating(i)}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(0)}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: "2px" }}
                  aria-label={`${i} ستاره`}
                >
                  <Star size={26} fill={i <= (hover || rating) ? "#f59e0b" : "none"} color={i <= (hover || rating) ? "#f59e0b" : "#cbd5e1"} />
                </button>
              ))}
            </span>
          </div>

          <div>
            <label style={{ fontSize: "0.82rem", color: "#5b6554", display: "block", marginBottom: "0.3rem" }}>متن دیدگاه *</label>
            <textarea style={{ ...inputStyle, minHeight: "100px", resize: "vertical" }} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder="تجربه خود از این محصول را بنویسید..." />
          </div>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "180px" }}>
              <label style={{ fontSize: "0.82rem", color: "#16a34a", display: "block", marginBottom: "0.3rem" }}>نقاط قوت (هر خط یک مورد)</label>
              <textarea style={{ ...inputStyle, minHeight: "60px" }} value={pros} onChange={(e) => setPros(e.target.value)} placeholder="کیفیت خوب&#10;قیمت مناسب" />
            </div>
            <div style={{ flex: 1, minWidth: "180px" }}>
              <label style={{ fontSize: "0.82rem", color: "#dc2626", display: "block", marginBottom: "0.3rem" }}>نقاط ضعف (هر خط یک مورد)</label>
              <textarea style={{ ...inputStyle, minHeight: "60px" }} value={cons} onChange={(e) => setCons(e.target.value)} placeholder="بسته‌بندی ضعیف" />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.85rem", color: "#5b6554" }}>آیا خرید این محصول را پیشنهاد می‌کنید؟</span>
            <button type="button" onClick={() => setRecommended(recommended === true ? null : true)}
              style={{ padding: "0.35rem 0.8rem", borderRadius: "999px", border: "1px solid", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700,
                borderColor: recommended === true ? "#16a34a" : "#dfe4d5", background: recommended === true ? "#dcfce7" : "#fff", color: recommended === true ? "#16a34a" : "#5b6554" }}>
              بله، پیشنهاد می‌کنم
            </button>
            <button type="button" onClick={() => setRecommended(recommended === false ? null : false)}
              style={{ padding: "0.35rem 0.8rem", borderRadius: "999px", border: "1px solid", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700,
                borderColor: recommended === false ? "#dc2626" : "#dfe4d5", background: recommended === false ? "#fee2e2" : "#fff", color: recommended === false ? "#dc2626" : "#5b6554" }}>
              خیر
            </button>
          </div>

          {msg && (
            <p style={{ margin: 0, fontSize: "0.88rem", fontWeight: 700, color: msg.ok ? "#16a34a" : "#dc2626" }}>{msg.text}</p>
          )}

          <div>
            <button type="button" onClick={() => void submit()} disabled={busy}
              style={{ padding: "0.6rem 1.6rem", borderRadius: "12px", border: "none", cursor: busy ? "wait" : "pointer", background: "#334420", color: "#fff", fontWeight: 800, fontSize: "0.92rem", opacity: busy ? 0.7 : 1 }}>
              {busy ? "در حال ثبت..." : "ثبت دیدگاه"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}