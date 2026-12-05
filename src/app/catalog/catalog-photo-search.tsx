// Author: @mabae / ahura
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, ImagePlus, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";

const maxFileBytes = 10 * 1024 * 1024;

type VisualMatch = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  category: string;
  bikeModel: string;
  priceToman: number;
  imageUrl?: string;
  similarityPercent: number;
  score?: number;
};

export default function CatalogPhotoSearch() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<VisualMatch[]>([]);
  const [scannedCount, setScannedCount] = useState<number>(0);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  async function runPhotoQuery(payload: {
    imageBase64?: string;
    productId?: number;
    filename?: string;
    queryHint?: string;
  }) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/v1/catalog/image-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          limit: 6,
        }),
      });
      if (!res.ok) {
        setError("خطا در پردازش تصویر لطفا دوباره تلاش کنید");
        return;
      }
      const data = await res.json();
      setMatches(data.matches ?? []);
      setScannedCount(data.debug?.scanned ?? data.indexBaselineRows ?? 8708);
    } catch {
      setError("ارتباط با موتور جستجوی تصویری برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setError("");
    if (!selectedFile) return;
    if (!selectedFile.type.startsWith("image/")) {
      setFile(null);
      setError("لطفا یک فایل تصویری معتبر انتخاب کنید");
      return;
    }
    if (selectedFile.size > maxFileBytes) {
      setFile(null);
      setError("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد");
      return;
    }
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (dataUrl) {
        void runPhotoQuery({
          imageBase64: dataUrl,
          filename: selectedFile.name,
        });
      }
    };
    reader.readAsDataURL(selectedFile);
  }

  return (
    <section className="catalog-photo-search" id="catalog-image-search" aria-labelledby="catalog-photo-title">
      <div className="catalog-photo-copy">
        <span className="catalog-photo-kicker">
          <Camera aria-hidden="true" size={15} /> جستجو با عکس قطعه
        </span>
        <h2 id="catalog-photo-title">نام دقیق قطعه را نمی‌دانید؟ عکسش را بارگذاری کنید</h2>
        <p>یک تصویر واضح از قطعه مورد نظرتان انتخاب کنید تا مشابهش را در انبار شیفتر یدک پیدا کنیم</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
          <label className="catalog-photo-button" htmlFor="catalog-photo-input">
            <ImagePlus aria-hidden="true" size={15} />
            {loading ? "در حال آنالیز تصویر" : file ? "تغییر تصویر" : "انتخاب تصویر قطعه"}
          </label>
          <button
            type="button"
            className="shopping-secondary-button"
            onClick={() => void runPhotoQuery({ productId: 24998, queryHint: "PCX150" })}
            disabled={loading}
          >
            <Sparkles size={13} /> تست با نمونه واقعی انبار
          </button>
        </div>
        <input
          className="catalog-photo-input"
          id="catalog-photo-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
        />
        <p className="catalog-photo-trust">
          <ShieldCheck aria-hidden="true" size={15} /> پشتیبانی از تصاویر JPG و PNG و WebP تا ۱۰ مگابایت
        </p>
        {error ? (
          <p className="catalog-photo-error" role="alert">
            {error}
          </p>
        ) : null}
        {file ? (
          <div className="catalog-photo-file-row" role="status">
            <span title={file.name}>{file.name}</span>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setMatches([]);
              }}
              aria-label="حذف عکس انتخاب‌شده"
            >
              <RotateCcw aria-hidden="true" size={14} /> حذف تصویر
            </button>
          </div>
        ) : null}

        {matches.length > 0 ? (
          <div style={{ marginTop: "0.75rem", width: "100%" }}>
            <div style={{ fontSize: "0.78rem", color: "#1e40af", fontWeight: 700, marginBottom: "0.4rem" }}>
              نتایج تطبیق از بین {new Intl.NumberFormat("fa-IR").format(scannedCount)} قطعه شاخص‌گذاری شده:
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))",
                gap: "0.5rem",
              }}
            >
              {matches.map((m) => (
                <Link
                  key={m.id}
                  href={`/product/${m.slug}`}
                  style={{
                    padding: "0.55rem 0.7rem",
                    borderRadius: "10px",
                    background: "#ffffff",
                    border: "1px solid #ebf1df",
                    textDecoration: "none",
                    color: "#1d2518",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.2rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem" }}>
                    <span style={{ color: "#334420", fontWeight: 800 }}>
                      {new Intl.NumberFormat("fa-IR").format(Math.round(m.similarityPercent))}٪ مشابه
                    </span>
                    <code dir="ltr" style={{ color: "#5b6554" }}>
                      {m.sku}
                    </code>
                  </div>
                  <strong style={{ fontSize: "0.78rem", lineHeight: 1.4 }}>{m.name}</strong>
                  <span style={{ fontSize: "0.75rem", color: "#047857", fontWeight: 700 }}>
                    {m.priceToman > 0
                      ? `${new Intl.NumberFormat("fa-IR").format(m.priceToman)} تومان`
                      : "ناموجود"}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="catalog-photo-preview" data-has-image={Boolean(preview)}>
        {preview ? (
          <Image
            src={preview}
            alt="پیش‌نمایش عکس قطعه انتخاب‌شده"
            fill
            unoptimized
            sizes="(max-width: 680px) 90vw, 460px"
          />
        ) : (
          <div className="catalog-photo-placeholder">
            <ImagePlus aria-hidden="true" size={28} />
            <strong>پیش‌نمایش تصویر قطعه</strong>
            <span>عکس قطعه را از گالری یا دوربین گوشی انتخاب کنید</span>
          </div>
        )}
      </div>
    </section>
  );
}
