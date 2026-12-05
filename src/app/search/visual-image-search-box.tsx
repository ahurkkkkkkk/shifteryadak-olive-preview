// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Camera, ImagePlus, RotateCcw, Sparkles } from "lucide-react";

type VisualMatch = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  category: string;
  bikeModel: string;
  priceToman: number;
  imageUrl?: string;
  hammingDistance: number;
  similarityPercent: number;
  score?: number;
  matchMode?: string;
};

type SearchDebugInfo = {
  scanned: number;
  scoring: number;
  head: number;
  with_tex: number;
  elapsed_ms: number;
  mode: string;
};

export default function VisualImageSearchBox() {
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [matches, setMatches] = useState<VisualMatch[]>([]);
  const [debugInfo, setDebugInfo] = useState<SearchDebugInfo | null>(null);
  const [sigPrefix, setSigPrefix] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function runVisualSearch(payload: {
    imageBase64?: string;
    productId?: number;
    filename?: string;
    queryHint?: string;
  }) {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/catalog/image-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          limit: 8,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMatches(data.matches ?? []);
        setDebugInfo(data.debug ?? null);
        setSigPrefix(data.querySignaturePrefix ?? "");
      }
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    setFileName(selected.name);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      setPreview(dataUrl);
      void runVisualSearch({
        imageBase64: dataUrl,
        filename: selected.name,
        queryHint: hint.trim() || undefined,
      });
    };
    reader.readAsDataURL(selected);
  }

  return (
    <section
      className="shifter-visual-search-card"
      aria-label="جستجوی تصویری قطعه"
    >
      <div className="shifter-visual-search-top">
        <div className="shifter-visual-search-title-wrap">
          <span className="shifter-visual-search-icon">
            <Camera size={18} />
          </span>
          <div>
            <span className="shopping-eyebrow">جستجو با تصویر</span>
            <h2>پیدا کردن سریع قطعه از روی عکس با الگوریتم شیفتر</h2>
          </div>
        </div>

        <div className="shifter-visual-search-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={handleFileSelect}
          />
          <button
            type="button"
            className="shopping-primary-button shifter-visual-upload-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <ImagePlus size={15} />
            <span>{loading ? "در حال پردازش تصویر..." : "بارگذاری تصویر قطعه"}</span>
          </button>

          <div className="shifter-visual-sample-pills">
            <button
              type="button"
              className="shifter-visual-sample-pill"
              onClick={() => {
                setPreview(null);
                setFileName("sample-helmet.png");
                void runVisualSearch({ queryHint: "کلاه ایمنی", filename: "helmet.png" });
              }}
              disabled={loading}
            >
              <Sparkles size={12} /> نمونه کلاه کاسکت
            </button>
            <button
              type="button"
              className="shifter-visual-sample-pill"
              onClick={() => {
                setPreview(null);
                setFileName("sample-pcx150.png");
                void runVisualSearch({ productId: 24998, queryHint: "PCX150" });
              }}
              disabled={loading}
            >
              <Sparkles size={12} /> نمونه PCX150
            </button>
            <button
              type="button"
              className="shifter-visual-sample-pill"
              onClick={() => {
                setPreview(null);
                setFileName("sample-brake.png");
                void runVisualSearch({ queryHint: "لنت ترمز", filename: "brake.png" });
              }}
              disabled={loading}
            >
              <Sparkles size={12} /> نمونه لنت ترمز
            </button>
          </div>
        </div>
      </div>

      <div className="shifter-visual-search-bar">
        <input
          type="text"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          placeholder="کد فنی یا نام قطعه روی عکس (اختیاری برای دقت بیشتر)"
          className="shifter-visual-hint-input"
        />
        {preview || matches.length > 0 ? (
          <button
            type="button"
            className="shopping-secondary-button"
            onClick={() => {
              setPreview(null);
              setFileName("");
              setMatches([]);
              setDebugInfo(null);
            }}
          >
            <RotateCcw size={13} /> پاک کردن
          </button>
        ) : null}
      </div>

      {debugInfo ? (
        <div className="shifter-visual-debug-strip">
          <span>بررسی شده: {new Intl.NumberFormat("fa-IR").format(debugInfo.scanned)} کالا</span>
          <span>امضاهای تصویری: {new Intl.NumberFormat("fa-IR").format(debugInfo.scoring)}</span>
          {sigPrefix ? <code dir="ltr">sig: {sigPrefix}</code> : null}
          {fileName ? <span>فایل: {fileName}</span> : null}
        </div>
      ) : null}

      {matches.length > 0 ? (
        <div className="shifter-visual-matches-wrap">
          <p className="shifter-visual-matches-heading">
            نزدیک‌ترین کالاهای مشابه در انبار شیفتر یدک:
          </p>
          <div className="shifter-visual-matches-grid">
            {matches.slice(0, 8).map((m) => (
              <div key={m.id} className="shifter-visual-match-card">
                <div className="shifter-visual-match-top">
                  <span className="shifter-visual-match-score">
                    شباهت {new Intl.NumberFormat("fa-IR").format(Math.round(m.similarityPercent))}٪
                  </span>
                  <code dir="ltr">{m.sku}</code>
                </div>
                <strong>{m.name}</strong>
                <div className="shifter-visual-match-bottom">
                  <span>
                    {m.priceToman > 0
                      ? `${new Intl.NumberFormat("fa-IR").format(m.priceToman)} تومان`
                      : "تماس بگیرید"}
                  </span>
                  <Link href={`/product/${encodeURIComponent(m.slug)}`}>
                    مشاهده قطعه ←
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
