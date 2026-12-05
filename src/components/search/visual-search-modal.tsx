// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Camera, ImagePlus, Loader2, Sparkles, UploadCloud, X } from "lucide-react";

async function fileToResizedDataUrl(source: Blob | File): Promise<string> {
  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 640) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 640) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL("image/jpeg", 0.9);
    }
  } catch {
    // Fallback to FileReader below
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = reject;
    reader.readAsDataURL(source);
  });
}

const SAMPLE_PARTS = [
  { label: "نمونه لنت ترمز", src: "/products/53513.png", filename: "sample-brake-pads.png" },
  { label: "نمونه کلاه کاسکت", src: "/products/55932.png", filename: "sample-helmet.png" },
  { label: "نمونه زنجیر و دنده", src: "/products/53092.png", filename: "sample-chain.png" },
];

export default function VisualSearchModal() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const [open, setOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOpen = () => {
      setErrorMsg("");
      setOpen(true);
    };
    window.addEventListener("shifter:open-visual-search", onOpen);
    return () => window.removeEventListener("shifter:open-visual-search", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const dispatchVisualQuery = useCallback(
    (imageBase64: string, filename: string) => {
      if (!imageBase64 || imageBase64.length < 128) {
        setErrorMsg("تصویر انتخاب‌شده معتبر نیست. لطفاً یک عکس واضح انتخاب کنید.");
        setBusy(false);
        return;
      }
      try {
        sessionStorage.setItem(
          "shiftery-pending-image-search",
          JSON.stringify({ imageBase64, filename }),
        );
      } catch {
        // ignore storage quota errors
      }
      setBusy(false);
      setOpen(false);
      setPreviewUrl(null);
      if (pathname === "/search" || pathname === "/shop" || pathname === "/find-parts") {
        window.dispatchEvent(
          new CustomEvent("shifter:run-pending-visual-search", {
            detail: { imageBase64, filename },
          }),
        );
      } else {
        router.push("/search#sss-results");
      }
    },
    [pathname, router],
  );

  const handleFile = useCallback(
    async (file?: File | null) => {
      if (!file) return;
      if (!file.type.toLowerCase().startsWith("image/")) {
        setErrorMsg("لطفاً فقط فایل تصویری (JPG، PNG یا WebP) انتخاب کنید.");
        return;
      }
      setErrorMsg("");
      setBusy(true);
      try {
        const dataUrl = await fileToResizedDataUrl(file);
        setPreviewUrl(dataUrl);
        window.setTimeout(() => dispatchVisualQuery(dataUrl, file.name), 320);
      } catch {
        setBusy(false);
        setErrorMsg("خطا در خواندن تصویر. لطفاً دوباره تلاش کنید.");
      }
    },
    [dispatchVisualQuery],
  );

  const handleSample = useCallback(
    async (src: string, filename: string) => {
      setErrorMsg("");
      setBusy(true);
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error("fetch failed");
        const blob = await res.blob();
        const dataUrl = await fileToResizedDataUrl(blob);
        setPreviewUrl(dataUrl);
        window.setTimeout(() => dispatchVisualQuery(dataUrl, filename), 280);
      } catch {
        setBusy(false);
        setErrorMsg("بارگذاری تصویر نمونه ناموفق بود.");
      }
    },
    [dispatchVisualQuery],
  );

  if (!open) return null;

  return (
    <div
      className="olive-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="olive-visual-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) setOpen(false);
      }}
    >
      <div className="olive-modal-card">
            <div className="olive-modal-head">
              <div className="olive-modal-title-group">
                <span className="olive-modal-icon-badge" aria-hidden="true">
                  <Camera size={18} />
                </span>
                <div>
                  <h2 id="olive-visual-modal-title">جستجوی تصویری قطعه</h2>
                  <p>عکس قطعه مورد نظر را بارگذاری کنید تا قطعات مشابه پیدا شوند</p>
                </div>
              </div>
              <button
                type="button"
                className="olive-modal-close"
                aria-label="بستن پنجره جستجوی تصویری"
                onClick={() => !busy && setOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="olive-modal-body">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />

              <button
                type="button"
                className={`olive-visual-dropzone ${dragActive ? "is-drag" : ""} ${busy ? "is-busy" : ""}`}
                onClick={() => !busy && inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  void handleFile(e.dataTransfer?.files?.[0]);
                }}
                disabled={busy}
              >
                {previewUrl ? (
                  <div className="olive-visual-preview-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="پیش‌نمایش قطعه" className="olive-visual-preview-img" />
                    {busy ? <span className="olive-visual-scan-beam" aria-hidden="true" /> : null}
                  </div>
                ) : (
                  <span className="olive-visual-drop-orb" aria-hidden="true">
                    {busy ? <Loader2 size={26} className="olive-spin" /> : <UploadCloud size={26} />}
                  </span>
                )}

                <strong>
                  {busy
                    ? "در حال آماده‌سازی تصویر و انتقال به قطعه‌یاب..."
                    : "انتخاب تصویر یا کشیدن و رها کردن عکس اینجا"}
                </strong>
                <span>پشتیبانی از JPG، PNG و WebP · یا گرفتن عکس مستقیم با دوربین موبایل</span>
                <span className="olive-visual-pick-pill">
                  <ImagePlus size={15} />
                  <span>انتخاب عکس از دستگاه</span>
                </span>
              </button>

              {errorMsg ? (
                <p className="olive-visual-error" role="alert">
                  {errorMsg}
                </p>
              ) : null}

              <div className="olive-visual-samples">
                <span className="olive-visual-samples-label">یا با یک نمونه سریع امتحان کنید:</span>
                <div className="olive-visual-samples-list">
                  {SAMPLE_PARTS.map((sample) => (
                    <button
                      key={sample.filename}
                      type="button"
                      className="olive-visual-sample-chip"
                      disabled={busy}
                      onClick={() => void handleSample(sample.src, sample.filename)}
                    >
                      <Sparkles size={13} />
                      <span>{sample.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
  );
}
