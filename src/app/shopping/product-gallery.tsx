// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import ProductArt from "./product-art";

function resolveGalleryUrl(url: string): string {
  const raw = (url ?? "").trim();
  if (!raw || raw === "/shiftery-logo.png" || raw.endsWith("/shiftery-logo.png")) return "";
  if (raw.startsWith("/wp-content/uploads/")) return `https://shifteryadak.ir${raw}`;
  return raw;
}

export default function ProductGallery({
  images,
  sku,
  category,
  imageUrl,
  alt,
  className = "",
}: {
  images: string[];
  sku: string;
  category?: string;
  imageUrl?: string;
  alt: string;
  className?: string;
}) {
  const resolved = (images ?? [])
    .map(resolveGalleryUrl)
    .filter((url) => url.length > 0);
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [mainFailed, setMainFailed] = useState(false);

  const count = resolved.length;
  const safeActive = count > 0 ? Math.min(active, count - 1) : 0;
  const current = count > 0 ? resolved[safeActive] : "";

  useEffect(() => {
    setMainFailed(false);
  }, [current]);

  const goPrev = useCallback(() => {
    if (count > 1) setActive((i) => (i - 1 + count) % count);
  }, [count]);
  const goNext = useCallback(() => {
    if (count > 1) setActive((i) => (i + 1) % count);
  }, [count]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
      if (e.key === "ArrowLeft") goNext();
      if (e.key === "ArrowRight") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen, goNext, goPrev]);

  if (count === 0 || mainFailed) {
    return <ProductArt sku={sku} category={category} imageUrl={imageUrl} alt={alt} className={className} />;
  }

  return (
    <div className={`shifter-product-gallery ${className}`} style={{ display: "flex", flexDirection: "column", gap: "0.6rem", width: "100%" }}>
      <div style={{ position: "relative", flexShrink: 0, width: "100%", borderRadius: "14px", overflow: "hidden", border: "1px solid #dfe4d5", background: "#f8fafc" }}>
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label="بزرگ‌نمایی تصویر محصول"
          style={{ display: "block", width: "100%", padding: 0, border: 0, background: "transparent", cursor: "zoom-in" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current}
            alt={alt}
            onError={() => setMainFailed(true)}
            style={{ width: "100%", height: "360px", objectFit: "contain", display: "block", background: "#ffffff", padding: "12px", boxSizing: "border-box" }}
          />
        </button>
        <span
          aria-hidden="true"
          style={{ position: "absolute", top: "8px", left: "8px", display: "inline-flex", alignItems: "center", gap: "4px", padding: "4px 8px", borderRadius: "999px", background: "rgba(15,23,42,0.65)", color: "#fff", fontSize: "0.72rem", fontWeight: 700 }}
        >
          <ZoomIn size={13} /> بزرگ‌نمایی
        </span>
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="تصویر قبلی"
              style={{ position: "absolute", top: "50%", right: "8px", transform: "translateY(-50%)", width: "34px", height: "34px", borderRadius: "999px", border: "1px solid #dfe4d5", background: "rgba(255,255,255,0.9)", color: "#1d2518", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="تصویر بعدی"
              style={{ position: "absolute", top: "50%", left: "8px", transform: "translateY(-50%)", width: "34px", height: "34px", borderRadius: "999px", border: "1px solid #dfe4d5", background: "rgba(255,255,255,0.9)", color: "#1d2518", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            >
              <ChevronLeft size={18} />
            </button>
            <span style={{ position: "absolute", bottom: "8px", right: "8px", padding: "2px 8px", borderRadius: "999px", background: "rgba(15,23,42,0.65)", color: "#fff", fontSize: "0.72rem", fontWeight: 700 }}>
              {new Intl.NumberFormat("fa-IR").format(safeActive + 1)} / {new Intl.NumberFormat("fa-IR").format(count)}
            </span>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }} role="listbox" aria-label="تصاویر محصول">
          {resolved.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`نمایش تصویر ${idx + 1}`}
              aria-selected={idx === safeActive}
              role="option"
              style={{ width: "62px", height: "62px", borderRadius: "10px", overflow: "hidden", padding: 0, cursor: "pointer", border: idx === safeActive ? "2px solid #334420" : "1px solid #dfe4d5", background: "#ffffff" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt=""
                onError={(e) => {
                  const t = e.currentTarget;
                  if (t.dataset.fbk !== "1") { t.dataset.fbk = "1"; t.src = "/shiftery-logo.png"; }
                }}
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            </button>
          ))}
        </div>
      ) : null}

      {zoomOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نمایش بزرگ تصویر محصول"
          onClick={() => setZoomOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(2,6,23,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="بستن"
            style={{ position: "absolute", top: "16px", right: "16px", width: "40px", height: "40px", borderRadius: "999px", border: 0, background: "rgba(255,255,255,0.15)", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goPrev(); }}
                aria-label="تصویر قبلی"
                style={{ position: "absolute", right: "16px", top: "50%", transform: "translateY(-50%)", width: "44px", height: "44px", borderRadius: "999px", border: 0, background: "rgba(255,255,255,0.15)", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <ChevronRight size={22} />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goNext(); }}
                aria-label="تصویر بعدی"
                style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", width: "44px", height: "44px", borderRadius: "999px", border: 0, background: "rgba(255,255,255,0.15)", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <ChevronLeft size={22} />
              </button>
            </>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            onError={(e) => {
              const t = e.currentTarget;
              if (t.dataset.fbk !== "1") { t.dataset.fbk = "1"; t.src = "/shiftery-logo.png"; }
            }}
            style={{ maxWidth: "92vw", maxHeight: "88vh", objectFit: "contain", borderRadius: "12px", background: "#ffffff" }}
          />
        </div>
      ) : null}
    </div>
  );
}