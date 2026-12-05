// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import { formatPublicOrderNumber } from "@/lib/order-number";
import { COUNTRIES } from "@/lib/countries";
import { AdminIcon } from "./icons";

const API_BASE =
  process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

// WordPress-style product attribute («ویژگی‌ها»). Author: @mabae / ahura
export interface StudioAttribute {
  name: string;
  values: string[];
  forVariations: boolean;
  visible: boolean;
}

// One purchasable variation of a variable product. Author: @mabae / ahura
export interface StudioVariation {
  id: string;
  options: Record<string, string>;
  priceToman: number;
  regularPriceToman: number;
  stockStatus: string;
  quantity: number;
  sku: string;
  imageUrl: string;
}

export interface AdminProductRecord {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  country?: string;
  category: string;
  categorySlug: string;
  categorySlugs: string[];
  bikeModel: string;
  priceToman: number;
  regularPriceToman: number;
  salePriceToman: number | null;
  discountPercent: number;
  discountMode?: "real" | "fake" | string;
  stockStatus: string;
  quantity: number;
  imageUrl: string;
  galleryUrls?: string[];
  clearImage?: boolean;
  description: string;
  attributes?: StudioAttribute[];
  variations?: StudioVariation[];
  productType?: "simple" | "variable" | string;
  source: string;
  sourceType: "cookma" | "excel" | "other_sites" | "manual" | string;
  cookmaHashId: string;
  cookmaSourceId: string;
  cookmaMarkupPercent: number | null;
  cookmaBaseToman: number;
  cookmaMatchedName?: string;
  sourceUpdatedAt?: string;
  otherSiteLink: string;
  otherSiteName: string;
  otherSiteMarkupPercent: number | null;
  otherSiteBaseToman: number;
  excelListId: string;
  excelFilename: string;
  excelMarkupPercent: number | null;
  excelBaseToman: number;
  updatedAt: string;
}

export interface AdminDiscountListRecord {
  id: string;
  name: string;
  discountMode: "real" | "fake" | string;
  discountPercent: number;
  productIds: string[];
  createdAt: string;
  updatedAt: string;
}

// One recorded price change for the product editor's history box
// (Author: @mabae / ahura).
interface PriceHistoryItem {
  recordedAt: string;
  jalali?: string;
  oldPriceToman: number;
  newPriceToman: number;
  event?: string;
  eventFa: string;
  source?: string;
}

async function convertFileToOptimizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("خطا در خواندن فایل تصویر"));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) {
        reject(new Error("فایل تصویر معتبر نیست"));
        return;
      }
      const img = new window.Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const maxDim = 800;
        let w = img.naturalWidth || img.width || 600;
        let h = img.naturalHeight || img.height || 600;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.max(1, Math.round((h * maxDim) / w));
            w = maxDim;
          } else {
            w = Math.max(1, Math.round((w * maxDim) / h));
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function DiscountCampaignStudio({
  selectedIds = [],
  onApplied,
}: {
  selectedIds?: string[];
  onApplied?: (msg: string) => void;
}) {
  const [lists, setLists] = useState<AdminDiscountListRecord[]>([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Global / Bulk Discount Form
  const [globalScope, setGlobalScope] = useState<string>("all");
  const [globalCategory, setGlobalCategory] = useState<string>("");
  const [globalMode, setGlobalMode] = useState<string>("apply_fake_discount_percent");
  const [globalPercent, setGlobalPercent] = useState<string>("15");
  const [globalBusy, setGlobalBusy] = useState(false);

  // Custom Discount List Builder Form
  const [listId, setListId] = useState<string>("");
  const [listName, setListName] = useState<string>("");
  const [listMode, setListMode] = useState<"real" | "fake">("fake");
  const [listPercent, setListPercent] = useState<string>("18");
  const [listProductIds, setListProductIds] = useState<string[]>([]);
  const [manualIdsInput, setManualIdsInput] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<AdminProductRecord[]>([]);
  const [savingList, setSavingList] = useState(false);

  const loadDiscountLists = useCallback(async () => {
    setLoadingLists(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/discounts/lists`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setLists(Array.isArray(json.items) ? json.items : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingLists(false);
    }
  }, []);

  useEffect(() => {
    void loadDiscountLists();
  }, [loadDiscountLists]);

  const handleSearchProductsForList = async (queryText: string) => {
    setSearchQuery(queryText);
    if (!queryText.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products?limit=8&q=${encodeURIComponent(queryText.trim())}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const json = await res.json();
        setSearchResults(Array.isArray(json.items) ? json.items : []);
      }
    } catch {
      // ignore
    }
  };

  const addProductIdToList = (pid: string) => {
    const clean = pid.trim();
    if (!clean) return;
    setListProductIds((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  };

  const addSelectedFromTableToList = () => {
    if (selectedIds.length === 0) return;
    setListProductIds((prev) => {
      const next = [...prev];
      for (const id of selectedIds) {
        if (!next.includes(id)) next.push(id);
      }
      return next;
    });
    setNotice(`${toPersianDigits(selectedIds.length)} محصول انتخاب‌شده به لیست تخفیف اضافه شد.`);
  };

  const addManualIdsToList = () => {
    const parts = manualIdsInput
      .split(/[\s,،;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setListProductIds((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.includes(p)) next.push(p);
      }
      return next;
    });
    setManualIdsInput("");
  };

  const runGlobalDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalBusy(true);
    try {
      const payload: Record<string, unknown> = {
        action: globalMode,
        value: Number(globalPercent) || 0,
      };
      if (globalScope === "selected") {
        payload.productIds = selectedIds;
      } else if (globalScope === "cookma" || globalScope === "excel" || globalScope === "other_sites") {
        payload.sourceType = globalScope;
      }
      if (globalCategory.trim()) {
        payload.category = globalCategory.trim();
      }
      const res = await fetch(`${API_BASE}/api/v1/admin/products/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        onApplied?.(json.message);
      } else {
        setNotice(json.message || "خطا در اعمال تخفیف.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    } finally {
      setGlobalBusy(false);
    }
  };

  const handleSaveAndApplyDiscountList = async (applyNow: boolean) => {
    if (!listName.trim()) {
      setNotice("لطفا یک نام برای لیست تخفیف وارد کنید.");
      return;
    }
    const finalIds = [...listProductIds];
    if (manualIdsInput.trim()) {
      for (const p of manualIdsInput.split(/[\s,،;\n]+/).map((s) => s.trim()).filter(Boolean)) {
        if (!finalIds.includes(p)) finalIds.push(p);
      }
    }
    if (finalIds.length === 0 && selectedIds.length > 0) {
      finalIds.push(...selectedIds);
    }
    if (finalIds.length === 0) {
      setNotice("لطفا حداقل یک محصول به لیست تخفیف اضافه کنید.");
      return;
    }

    setSavingList(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/discounts/lists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listId || undefined,
          name: listName.trim(),
          discountMode: listMode,
          discountPercent: Number(listPercent) || 0,
          productIds: finalIds,
          applyNow,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setListId("");
        setListName("");
        setListProductIds([]);
        setManualIdsInput("");
        await loadDiscountLists();
        onApplied?.(json.message);
      } else {
        setNotice(json.message || "خطا در ذخیره لیست تخفیف.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    } finally {
      setSavingList(false);
    }
  };

  const handleApplySavedList = async (
    list: AdminDiscountListRecord,
    clear = false,
  ) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/discounts/lists/${encodeURIComponent(list.id)}/apply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discountMode: list.discountMode,
            discountPercent: list.discountPercent,
            clear,
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        await loadDiscountLists();
        onApplied?.(json.message);
      }
    } catch {
      setNotice("خطا در اجرای لیست تخفیف.");
    }
  };

  const handleDeleteSavedList = async (id: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/discounts/lists/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        await loadDiscountLists();
      }
    } catch {
      setNotice("خطا در حذف لیست تخفیف.");
    }
  };

  return (
    <section className="admin-card">
      <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "8px" }}>
        <div>
          <h2>
            استودیو تخفیف‌ها: تخفیف صوری (نمایشی)، تخفیف سراسری همه محصولات و ساخت لیست تخفیف
          </h2>
          <p>
            اعمال تخفیف واقعی (کاهش قیمت فروش) یا تخفیف صوری/نمایشی (حفظ قیمت فروش فعلی و افزایش قیمت خط‌خورده قبل از تخفیف) روی همه کالاها یا لیست انتخابی شما
          </p>
        </div>
      </header>

      <div className="admin-card-body" style={{ display: "grid", gap: "16px" }}>
        {notice ? (
          <div
            className="admin-demo-notice"
            style={{
              margin: 0,
              justifyContent: "space-between",
              alignItems: "center",
              background: "#ecfdf5",
              borderColor: "#6ee7b7",
              color: "#065f46",
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              className="admin-button secondary"
              style={{ minHeight: "28px", padding: "3px 10px" }}
              onClick={() => setNotice(null)}
            >
              بستن
            </button>
          </div>
        ) : null}

        <div className="admin-section-grid">
          {/* Box 1: All-Products / Source / Category Real or Fake Discount */}
          <form
            onSubmit={runGlobalDiscount}
            style={{
              padding: "14px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              display: "grid",
              gap: "11px",
              alignContent: "start",
            }}
          >
            <strong style={{ fontSize: "12px", color: "#0f172a" }}>
              ۱. اعمال تخفیف سراسری (همه محصولات / منبع / دسته‌بندی)
            </strong>
            <label className="admin-local-field">
              <span className="admin-local-label">دامنه محصولات هدف</span>
              <select
                value={globalScope}
                onChange={(e) => setGlobalScope(e.target.value)}
              >
                <option value="all">همه محصولات فروشگاه (سراسری کل کاتالوگ)</option>
                <option value="selected">
                  فقط محصولات تیک‌خورده در جدول ({toPersianDigits(selectedIds.length)} مورد)
                </option>
                <option value="cookma">همه محصولات منبع کوکما (Cookma)</option>
                <option value="excel">همه محصولات لیست‌های اکسل</option>
                <option value="other_sites">همه محصولات سایت‌های همکار</option>
              </select>
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">
                فیلتر دسته‌بندی (اختیاری، خالی یعنی همه دسته‌ها)
              </span>
              <input
                placeholder="مثال: هوندا کلیک یا لنت ترمز"
                value={globalCategory}
                onChange={(e) => setGlobalCategory(e.target.value)}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">نوع عملیات تخفیف</span>
              <select
                value={globalMode}
                onChange={(e) => setGlobalMode(e.target.value)}
              >
                <option value="apply_fake_discount_percent">
                  تخفیف صوری و نمایشی (حفظ قیمت فعلی و افزایش قیمت خط‌خورده)
                </option>
                <option value="apply_discount_percent">
                  تخفیف واقعی (کاهش قیمت فروش ویژه به اندازه درصد تخفیف)
                </option>
                <option value="clear_discount">
                  حذف کامل تخفیف‌ها و بازگشت به قیمت اصلی
                </option>
              </select>
            </label>

            {globalMode !== "clear_discount" ? (
              <label className="admin-local-field">
                <span className="admin-local-label">درصد تخفیف (۱ تا ۸۵ درصد)</span>
                <input
                  type="number"
                  min={1}
                  max={85}
                  style={{ direction: "ltr" }}
                  value={globalPercent}
                  onChange={(e) => setGlobalPercent(e.target.value)}
                />
              </label>
            ) : null}

            <button
              type="submit"
              className="admin-button"
              disabled={globalBusy}
              style={{ marginTop: "4px" }}
            >
              {globalBusy
                ? "در حال اعمال روی محصولات..."
                : globalMode === "clear_discount"
                  ? "پاک کردن تخفیف‌ها در این دامنه"
                  : globalMode === "apply_fake_discount_percent"
                    ? `اعمال ٪${toPersianDigits(globalPercent)} تخفیف صوری / نمایشی`
                    : `اعمال ٪${toPersianDigits(globalPercent)} تخفیف واقعی`}
            </button>
          </form>

          {/* Box 2: Custom Product List Discount Builder */}
          <div
            style={{
              padding: "14px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              display: "grid",
              gap: "10px",
              alignContent: "start",
            }}
          >
            <strong style={{ fontSize: "12px", color: "#0f172a" }}>
              ۲. ساخت لیست محصولات سفارشی و اعمال تخفیف بر اساس لیست
            </strong>

            <div className="admin-local-fields">
              <label className="admin-local-field">
                <span className="admin-local-label">نام لیست تخفیف</span>
                <input
                  placeholder="مثال: جشنواره قطعات پرفروش یا لیست تخفیف صوری"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                />
              </label>
              <label className="admin-local-field">
                <span className="admin-local-label">نوع تخفیف و درصد</span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <select
                    style={{ flex: 1, minWidth: "140px" }}
                    value={listMode}
                    onChange={(e) => setListMode(e.target.value as "real" | "fake")}
                  >
                    <option value="fake">تخفیف صوری و نمایشی</option>
                    <option value="real">تخفیف واقعی</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={85}
                    style={{ width: "82px", flex: "0 0 82px", direction: "ltr" }}
                    value={listPercent}
                    onChange={(e) => setListPercent(e.target.value)}
                  />
                </div>
              </label>
            </div>

            {/* Search & Add Products to List */}
            <div className="admin-local-field">
              <span className="admin-local-label">
                جستجو و افزودن کالا به لیست (یا انتخاب از جدول پایین)
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <input
                  placeholder="جستجوی نام کالا یا کد فنی برای افزودن به لیست..."
                  value={searchQuery}
                  onChange={(e) => void handleSearchProductsForList(e.target.value)}
                  style={{ flex: 1, minWidth: "160px" }}
                />
                {selectedIds.length > 0 ? (
                  <button
                    type="button"
                    className="admin-button secondary"
                    onClick={addSelectedFromTableToList}
                  >
                    + افزودن {toPersianDigits(selectedIds.length)} کالای تیک‌خورده جدول
                  </button>
                ) : null}
              </div>

              {searchResults.length > 0 ? (
                <div
                  style={{
                    marginTop: "6px",
                    maxHeight: "150px",
                    overflowY: "auto",
                    border: "1px solid #dbe3ef",
                    borderRadius: "8px",
                    background: "#fff",
                    padding: "6px",
                    display: "grid",
                    gap: "4px",
                  }}
                >
                  {searchResults.map((sr) => (
                    <div
                      key={sr.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        fontSize: "10px",
                        padding: "4px 6px",
                        borderRadius: "6px",
                        background: listProductIds.includes(sr.id) ? "#eff6ff" : "transparent",
                      }}
                    >
                      <span>
                        <strong>#{sr.id}</strong> | {sr.name} ({formatPriceToman(sr.priceToman)})
                      </span>
                      <button
                        type="button"
                        className="admin-mini-pic-btn"
                        onClick={() => addProductIdToList(sr.id)}
                      >
                        {listProductIds.includes(sr.id) ? "✓ در لیست" : "+ افزودن"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="admin-local-field">
              <span className="admin-local-label">
                افزودن دستی شناسه‌ها یا کدهای فنی (جداشده با کاما یا فاصله)
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <input
                  style={{ flex: 1, minWidth: "150px", direction: "ltr" }}
                  placeholder="53092, 53090, SHF-104..."
                  value={manualIdsInput}
                  onChange={(e) => setManualIdsInput(e.target.value)}
                />
                <button
                  type="button"
                  className="admin-button secondary"
                  onClick={addManualIdsToList}
                >
                  افزودن
                </button>
              </div>
            </div>

            {listProductIds.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", alignItems: "center" }}>
                <span style={{ fontSize: "10px", fontWeight: 800, color: "#1d4ed8" }}>
                  کالاهای داخل لیست ({toPersianDigits(listProductIds.length)} مورد):
                </span>
                {listProductIds.slice(0, 18).map((pid) => (
                  <span
                    key={pid}
                    className="admin-source-badge cookma"
                    style={{ cursor: "pointer" }}
                    onClick={() =>
                      setListProductIds((prev) => prev.filter((x) => x !== pid))
                    }
                    title="کلیک برای حذف از لیست"
                  >
                    #{pid} ✕
                  </span>
                ))}
                {listProductIds.length > 18 ? (
                  <span style={{ fontSize: "9px", color: "#64748b" }}>
                    +{toPersianDigits(listProductIds.length - 18)} مورد دیگر
                  </span>
                ) : null}
                <button
                  type="button"
                  className="admin-mini-pic-btn danger"
                  onClick={() => setListProductIds([])}
                >
                  پاک کردن لیست
                </button>
              </div>
            ) : null}

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
              <button
                type="button"
                className="admin-button"
                disabled={savingList}
                onClick={() => void handleSaveAndApplyDiscountList(true)}
              >
                {savingList
                  ? "در حال ذخیره و اعمال..."
                  : "ذخیره لیست و اعمال فوری تخفیف روی کالاهای لیست"}
              </button>
              <button
                type="button"
                className="admin-button secondary"
                disabled={savingList}
                onClick={() => void handleSaveAndApplyDiscountList(false)}
              >
                فقط ذخیره لیست برای استفاده بعدی
              </button>
            </div>
          </div>
        </div>

        {/* Saved Discount Lists Table */}
        <div>
          <strong style={{ fontSize: "11px", display: "block", marginBottom: "8px" }}>
            لیست‌های تخفیف ذخیره‌شده ({toPersianDigits(lists.length)} لیست)
          </strong>
          {loadingLists ? (
            <div style={{ fontSize: "10px", color: "#64748b" }}>
              در حال دریافت لیست‌های تخفیف...
            </div>
          ) : lists.length === 0 ? (
            <div
              style={{
                padding: "12px",
                borderRadius: "10px",
                background: "#f8fafc",
                border: "1px dashed #cbd5e1",
                fontSize: "10px",
                color: "#64748b",
              }}
            >
              هنوز لیست تخفیف اختصاصی نساخته‌اید. از فرم بالا می‌توانید لیست کالاهای دلخواه خود را بسازید و روی آن‌ها تخفیف واقعی یا صوری اعمال کنید.
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>نام لیست تخفیف</th>
                    <th>نوع تخفیف</th>
                    <th>درصد تخفیف</th>
                    <th>تعداد کالاهای لیست</th>
                    <th>عملیات روی لیست</th>
                  </tr>
                </thead>
                <tbody>
                  {lists.map((lst) => (
                    <tr key={lst.id}>
                      <td>
                        <strong>{lst.name}</strong>
                      </td>
                      <td>
                        <span
                          className={
                            lst.discountMode === "fake"
                              ? "admin-source-badge other_sites"
                              : "admin-source-badge excel"
                          }
                        >
                          {lst.discountMode === "fake"
                            ? "تخفیف صوری / نمایشی (افزایش قیمت قبل از تخفیف)"
                            : "تخفیف واقعی (کاهش قیمت فروش)"}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: "#059669" }}>
                          ٪{toPersianDigits(lst.discountPercent)}
                        </strong>
                      </td>
                      <td>{toPersianDigits(lst.productIds.length)} کالا</td>
                      <td>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="admin-button"
                            style={{ minHeight: "26px", padding: "3px 8px" }}
                            onClick={() => void handleApplySavedList(lst, false)}
                          >
                            اعمال تخفیف لیست
                          </button>
                          <button
                            type="button"
                            className="admin-button secondary"
                            style={{ minHeight: "26px", padding: "3px 8px" }}
                            onClick={() => void handleApplySavedList(lst, true)}
                          >
                            حذف تخفیف کالاهای لیست
                          </button>
                          <button
                            type="button"
                            className="admin-button secondary"
                            style={{ minHeight: "26px", padding: "3px 8px" }}
                            onClick={() => {
                              setListId(lst.id);
                              setListName(lst.name);
                              setListMode(lst.discountMode === "real" ? "real" : "fake");
                              setListPercent(String(lst.discountPercent));
                              setListProductIds(lst.productIds);
                            }}
                          >
                            ویرایش لیست
                          </button>
                          <button
                            type="button"
                            className="admin-mini-pic-btn danger"
                            onClick={() => void handleDeleteSavedList(lst.id)}
                          >
                            حذف لیست
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

interface ProductSummary {
  totalCatalog: number;
  inStockCount: number;
  outOfStockCount: number;
  discountedCount: number;
  cookmaCount: number;
  excelCount: number;
  otherSitesCount: number;
  manualCount?: number;
}

export function ProductManagementStudio() {
  const [items, setItems] = useState<AdminProductRecord[]>([]);
  const [summary, setSummary] = useState<ProductSummary | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [q, setQ] = useState("");
  const [sourceType, setSourceType] = useState("all");
  const [stockStatus, setStockStatus] = useState("all");
  const [sort, setSort] = useState("id_desc");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("apply_fake_discount_percent");
  const [bulkValue, setBulkValue] = useState("15");
  const [bulkBusy, setBulkBusy] = useState(false);

  // Full 1:1 Product Editor / Creator Modal
  const [editingProduct, setEditingProduct] = useState<AdminProductRecord | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [refreshingLiveCookma, setRefreshingLiveCookma] = useState(false);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryItem[]>([]);
  const [priceHistoryLoading, setPriceHistoryLoading] = useState(false);
  const [newGalleryUrlInput, setNewGalleryUrlInput] = useState("");

  // Category selector + admin-configurable markup defaults
  const [categoryOptions, setCategoryOptions] = useState<{ id: number; slug: string; name: string }[]>([]);
  const [brandOptions, setBrandOptions] = useState<{ name: string; count: number }[]>([]);
  const [pricingDefaults, setPricingDefaults] = useState({ cookma: 40, other: 20, excel: 15 });
  const [categoryPicker, setCategoryPicker] = useState("");
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [newCatBusy, setNewCatBusy] = useState(false);

  // Inline Quick Edit State
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickRegPrice, setQuickRegPrice] = useState("");
  const [quickDiscountPct, setQuickDiscountPct] = useState("");
  const [quickSalePrice, setQuickSalePrice] = useState("");
  const [quickStock, setQuickStock] = useState("in_stock");

  // Price-driven discount: entering regular + sale price auto-derives the percent,
  // and entering a percent auto-derives the sale price. No manual math required.
  const quickSaleFromPct = (reg: number, pct: number): string =>
    reg > 0 && pct > 0 ? String(Math.ceil((reg * (1 - pct / 100)) / 1000) * 1000) : "";
  const quickPctFromSale = (reg: number, sale: number): string =>
    reg > 0 && sale > 0 && sale < reg ? String(Math.round(((reg - sale) / reg) * 100)) : "0";

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "30",
        sort,
      });
      if (q.trim()) params.set("q", q.trim());
      if (sourceType !== "all") params.set("sourceType", sourceType);
      if (stockStatus !== "all") params.set("stockStatus", stockStatus);

      const res = await fetch(`${API_BASE}/api/v1/admin/products?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setItems(Array.isArray(json.items) ? json.items : []);
        if (json.summary) setSummary(json.summary);
        if (json.pagination) {
          setTotalPages(json.pagination.totalPages || 1);
          setTotalFiltered(json.pagination.totalFiltered || 0);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [page, q, sourceType, stockStatus, sort]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/v1/catalog/categories`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data.items) ? data.items : [];
          setCategoryOptions(
            rows
              .filter((r: { slug?: unknown; name?: unknown }) => r && r.slug && r.name)
              .map((r: { id?: unknown; slug?: unknown; name?: unknown }) => ({ id: Number(r.id) || 0, slug: String(r.slug), name: String(r.name) })),
          );
        }
      } catch {
        // category list is optional for the editor
      }
      try {
        const res = await fetch(`${API_BASE}/api/v1/admin/pricing/settings`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const s = data.settings || {};
          setPricingDefaults({
            cookma: Number(s.defaultCookmaMarkupPercent ?? 40),
            other: Number(s.defaultOtherSiteMarkupPercent ?? 20),
            excel: Number(s.defaultExcelMarkupPercent ?? 15),
          });
        }
      } catch {
        // fall back to built-in defaults
      }
      try {
        const res = await fetch(`${API_BASE}/api/v1/admin/brands`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const rows = Array.isArray(data.items) ? data.items : [];
          setBrandOptions(
            rows
              .filter((r: { name?: unknown }) => r && r.name)
              .map((r: { name?: unknown; count?: unknown }) => ({ name: String(r.name), count: Number(r.count) || 0 })),
          );
        }
      } catch {
        // brand list is optional for the editor
      }
    })();
  }, []);

  const addCategorySlug = (slug: string) => {
    if (!editingProduct) return;
    const opt = categoryOptions.find((c) => c.slug === slug);
    if (!opt) return;
    const slugs = Array.from(new Set([...(editingProduct.categorySlugs || []), slug]));
    setEditingProduct({
      ...editingProduct,
      categorySlugs: slugs,
      categorySlug: slugs[0] || editingProduct.categorySlug,
      category: opt.name,
    });
    setCategoryPicker("");
  };

  const removeCategorySlug = (slug: string) => {
    if (!editingProduct) return;
    const slugs = (editingProduct.categorySlugs || []).filter((s) => s !== slug);
    setEditingProduct({ ...editingProduct, categorySlugs: slugs, categorySlug: slugs[0] || "" });
  };

  const createCategory = async () => {
    const name = newCatName.trim();
    const slug = newCatSlug.trim().toLowerCase();
    if (!name || !slug) {
      setNotice("برای ساخت دسته‌بندی جدید، نام و نامک انگلیسی لازم است.");
      return;
    }
    setNewCatBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(data?.error === "category_slug_already_exists" ? "این نامک قبلا ثبت شده است." : "ساخت دسته‌بندی ناموفق بود.");
        return;
      }
      const cat = data.category || { name, slug };
      setCategoryOptions((prev) => [...prev, { id: Number(cat.id) || 0, slug: String(cat.slug), name: String(cat.name) }]);
      setNewCatName("");
      setNewCatSlug("");
      addCategorySlug(String(cat.slug));
      setNotice(`دسته‌بندی «${cat.name}» ساخته شد. صفحه آن: /product-category/${cat.slug}`);
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    } finally {
      setNewCatBusy(false);
    }
  };

  const openCreateModal = () => {
    setIsCreatingNew(true);
    setNewGalleryUrlInput("");
    setEditingProduct({
      id: "",
      slug: "",
      name: "",
      sku: "",
      brand: "هوندا / کوکما",
      country: "",
      category: "لوازم یدکی موتور سیکلت",
      categorySlug: "motorcycle-spare-parts",
      categorySlugs: ["motorcycle-spare-parts"],
      bikeModel: "همه مدل‌ها",
      priceToman: 0,
      regularPriceToman: 0,
      salePriceToman: null,
      discountPercent: 0,
      discountMode: "real",
      stockStatus: "in_stock",
      quantity: 5,
      imageUrl: "/shiftery-logo.png",
      galleryUrls: [],
      description: "",
      attributes: [],
      variations: [],
      productType: "simple",
      source: "admin-created",
      sourceType: "cookma",
      cookmaHashId: "",
      cookmaSourceId: "",
      cookmaMarkupPercent: pricingDefaults.cookma,
      cookmaBaseToman: 0,
      otherSiteLink: "",
      otherSiteName: "",
      otherSiteMarkupPercent: pricingDefaults.other,
      otherSiteBaseToman: 0,
      excelListId: "",
      excelFilename: "",
      excelMarkupPercent: pricingDefaults.excel,
      excelBaseToman: 0,
      updatedAt: "",
    });
  };

  const openEditModal = (product: AdminProductRecord) => {
    setIsCreatingNew(false);
    setNewGalleryUrlInput("");
    const currentGallery = Array.isArray(product.galleryUrls)
      ? [...product.galleryUrls]
      : product.imageUrl && product.imageUrl !== "/shiftery-logo.png"
        ? [product.imageUrl]
        : [];
    setEditingProduct({
      ...product,
      galleryUrls: currentGallery,
      discountMode: product.discountMode || "real",
    });
  };

  const handleQuickAddRowPicture = async (product: AdminProductRecord, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    try {
      const dataUrl = await convertFileToOptimizedDataUrl(fileList[0]);
      const existingGallery = Array.isArray(product.galleryUrls) ? [...product.galleryUrls] : [];
      if (
        product.imageUrl &&
        product.imageUrl !== "/shiftery-logo.png" &&
        !existingGallery.includes(product.imageUrl)
      ) {
        existingGallery.unshift(product.imageUrl);
      }
      const nextGallery = [dataUrl, ...existingGallery.filter((u) => u !== dataUrl)];
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(product.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: product.name,
            imageUrl: dataUrl,
            galleryUrls: nextGallery,
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(`تصویر جدید برای محصول #${product.id} آپلود و ذخیره شد.`);
        await loadProducts();
      }
    } catch {
      setNotice("خطا در آپلود تصویر محصول.");
    }
  };

  const handleQuickRemoveRowPicture = async (product: AdminProductRecord) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(product.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: product.name,
            clearImage: true,
            galleryUrls: [],
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(`تصویر محصول #${product.id} حذف شد.`);
        await loadProducts();
      }
    } catch {
      setNotice("خطا در حذف تصویر محصول.");
    }
  };

  const handleModalUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !editingProduct) return;
    const uploadedUrls: string[] = [];
    for (let i = 0; i < fileList.length; i++) {
      try {
        const dUrl = await convertFileToOptimizedDataUrl(fileList[i]);
        uploadedUrls.push(dUrl);
      } catch {
        // skip invalid file
      }
    }
    if (uploadedUrls.length === 0) return;
    const prevGallery = Array.isArray(editingProduct.galleryUrls)
      ? [...editingProduct.galleryUrls]
      : [];
    const nextGallery = [...prevGallery];
    for (const u of uploadedUrls) {
      if (!nextGallery.includes(u)) nextGallery.push(u);
    }
    const primary =
      !editingProduct.imageUrl || editingProduct.imageUrl === "/shiftery-logo.png"
        ? nextGallery[0]
        : editingProduct.imageUrl;
    setEditingProduct({
      ...editingProduct,
      imageUrl: primary,
      galleryUrls: nextGallery,
      clearImage: false,
    });
  };

  const handleModalAddGalleryUrl = () => {
    if (!editingProduct || !newGalleryUrlInput.trim()) return;
    const url = newGalleryUrlInput.trim();
    const prevGallery = Array.isArray(editingProduct.galleryUrls)
      ? [...editingProduct.galleryUrls]
      : [];
    const nextGallery = prevGallery.includes(url) ? prevGallery : [...prevGallery, url];
    const primary =
      !editingProduct.imageUrl || editingProduct.imageUrl === "/shiftery-logo.png"
        ? url
        : editingProduct.imageUrl;
    setEditingProduct({
      ...editingProduct,
      imageUrl: primary,
      galleryUrls: nextGallery,
      clearImage: false,
    });
    setNewGalleryUrlInput("");
  };

  const handleModalRemoveGalleryImage = (urlToRemove: string) => {
    if (!editingProduct) return;
    const prevGallery = Array.isArray(editingProduct.galleryUrls)
      ? editingProduct.galleryUrls
      : [];
    const nextGallery = prevGallery.filter((u) => u !== urlToRemove);
    const nextPrimary =
      editingProduct.imageUrl === urlToRemove
        ? (nextGallery[0] || "/shiftery-logo.png")
        : editingProduct.imageUrl;
    setEditingProduct({
      ...editingProduct,
      imageUrl: nextPrimary,
      galleryUrls: nextGallery,
      clearImage: nextGallery.length === 0 && nextPrimary === "/shiftery-logo.png",
    });
  };

  // Build the cartesian product of all "for variations" attributes into
  // purchasable variations (WordPress-style). Author: @mabae / ahura
  const generateVariationsFromAttributes = () => {
    if (!editingProduct) return;
    const axes = (editingProduct.attributes || []).filter(
      (a) => a.forVariations && a.values.length > 0,
    );
    if (axes.length === 0) {
      setNotice("ابتدا یک ویژگی با تیک «استفاده برای متغیرها» و حداقل یک مقدار بسازید.");
      return;
    }
    let combos: Record<string, string>[] = [{}];
    for (const axis of axes) {
      const next: Record<string, string>[] = [];
      for (const c of combos) {
        for (const v of axis.values) {
          next.push({ ...c, [axis.name]: v });
          if (next.length >= 200) break;
        }
        if (next.length >= 200) break;
      }
      combos = next;
      if (combos.length >= 200) break;
    }
    const basePrice = editingProduct.priceToman || 0;
    const variations: StudioVariation[] = combos.map((options, i) => ({
      id: `var-${i + 1}`,
      options,
      priceToman: basePrice,
      regularPriceToman: editingProduct.regularPriceToman || basePrice,
      stockStatus: "in_stock",
      quantity: editingProduct.quantity || 0,
      sku: "",
      imageUrl: "",
    }));
    setEditingProduct({
      ...editingProduct,
      variations,
      productType: "variable",
    });
    setNotice(`${variations.length} متغیر ساخته شد. قیمت/موجودی هرکدام را تنظیم و ذخیره کنید.`);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const url = isCreatingNew
        ? `${API_BASE}/api/v1/admin/products`
        : `${API_BASE}/api/v1/admin/products/${encodeURIComponent(editingProduct.id)}`;
      const method = isCreatingNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProduct),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message || "محصول با موفقیت ذخیره شد.");
        setEditingProduct(null);
        await loadProducts();
      } else {
        setNotice(json.message || "خطا در ذخیره محصول.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور هنگام ذخیره محصول.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: AdminProductRecord) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(product.id)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message || "محصول حذف شد.");
        if (editingProduct?.id === product.id) {
          setEditingProduct(null);
        }
        await loadProducts();
      }
    } catch {
      setNotice("خطا در حذف محصول.");
    }
  };

  const handleRefreshSourcePrice = async (
    productId: string,
    source: "cookma" | "other_sites" | "excel",
    markupPercent?: number | null,
  ) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(productId)}/refresh-source`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source,
            markupPercent: markupPercent ?? undefined,
          }),
        },
      );
      const json = await res.json();
      if (json.ok && json.product) {
        setNotice(json.message);
        if (editingProduct && editingProduct.id === productId) {
          setEditingProduct(json.product);
        }
        await loadProducts();
      } else {
        setNotice(json.message || "خطا در محاسبه قیمت از منبع.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    }
  };

  const loadPriceHistory = async (productId: string) => {
    setPriceHistoryLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(productId)}/price-history`,
        { cache: "no-store" },
      );
      const json = await res.json();
      setPriceHistory(Array.isArray(json.items) ? json.items : []);
    } catch {
      setPriceHistory([]);
    } finally {
      setPriceHistoryLoading(false);
    }
  };

  const editingProductId = editingProduct?.id ?? null;
  useEffect(() => {
    if (!editingProductId || isCreatingNew) {
      setPriceHistory([]);
      return;
    }
    void loadPriceHistory(editingProductId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProductId, isCreatingNew]);

  const handleLiveCookmaRefresh = async (productId: string) => {
    setRefreshingLiveCookma(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(productId)}/refresh-cookma`,
        { method: "POST" },
      );
      const json = await res.json();
      if (json.ok && json.product) {
        setNotice(json.message || "قیمت زنده از کوکما اعمال شد.");
        if (editingProduct && editingProduct.id === productId) {
          setEditingProduct(json.product);
        }
        await loadProducts();
        void loadPriceHistory(productId);
      } else {
        setNotice(json.message || "محصول در کوکما یافت نشد.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور هنگام بروزرسانی زنده کوکما.");
    } finally {
      setRefreshingLiveCookma(false);
    }
  };

  const startQuickEdit = (p: AdminProductRecord) => {
    setQuickEditId(p.id);
    setQuickRegPrice(String(p.regularPriceToman));
    setQuickDiscountPct(String(p.discountPercent || 0));
    setQuickSalePrice(p.salePriceToman ? String(p.salePriceToman) : "");
    setQuickStock(p.stockStatus);
  };

  const saveQuickEdit = async (p: AdminProductRecord) => {
    const reg = Number(quickRegPrice) || 0;
    const sale = quickSalePrice.trim() ? Number(quickSalePrice) : null;
    const disc =
      sale && reg > 0 && sale < reg
        ? Math.round(((reg - sale) / reg) * 100)
        : Number(quickDiscountPct) || 0;
    const finalSale =
      sale && reg > 0 && sale < reg
        ? sale
        : disc > 0 && reg > 0
          ? Math.ceil((reg * (1 - disc / 100)) / 1000) * 1000
          : null;
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/products/${encodeURIComponent(p.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: p.name,
            regularPriceToman: reg,
            salePriceToman: finalSale,
            discountPercent: disc > 0 ? disc : 0,
            stockStatus: quickStock,
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setQuickEditId(null);
        await loadProducts();
      }
    } catch {
      setNotice("خطا در ذخیره ویرایش سریع.");
    }
  };

  const runBulkOperation = async () => {
    setBulkBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/products/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: selectedIds.length > 0 ? selectedIds : undefined,
          sourceType: selectedIds.length === 0 && sourceType !== "all" ? sourceType : undefined,
          action: bulkAction,
          value: Number(bulkValue) || 0,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setSelectedIds([]);
        await loadProducts();
      }
    } catch {
      setNotice("خطا در اجرای عملیات گروهی.");
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((i) => i.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const sourceLabel = (st: string) => {
    if (st === "excel") return "لیست اکسل";
    if (st === "other_sites") return "سایت همکار";
    if (st === "cookma") return "کوکما";
    return "سایر / بدون منبع";
  };

  return (
    <div className="admin-stack">
      {/* KPI Overview */}
      {summary ? (
        <section className="admin-kpis" aria-label="آمار کاتالوگ محصولات">
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کل قطعات کاتالوگ واقعی</span>
              <AdminIcon name="products" />
            </div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.totalCatalog.toLocaleString("en-US"))}
            </div>
            
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کالاهای دارای تخفیف ویژه</span>
              <AdminIcon name="promotions" />
            </div>
            <div className="admin-kpi-value" style={{ color: "#059669" }}>
              {toPersianDigits(summary.discountedCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              دارای قیمت فروش ویژه و درصد تخفیف فعال
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کالاهای متصل به کوکما</span>
              <AdminIcon name="catalog-jobs" />
            </div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.cookmaCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              بروزرسانی خودکار قیمت و موجودی فقط از سایت کوکما، هر ۶ ساعت
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کالاهای سایت‌های همکار</span>
              <AdminIcon name="catalog-jobs" />
            </div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.otherSitesCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              قیمت‌گذاری جدا از کوکما، از سایت‌های همکار (mrkasket، gazzero و...)
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کالاهای لیست اکسل (هانی موتور و...)</span>
              <AdminIcon name="catalog-taxonomy" />
            </div>
            <div className="admin-kpi-value" style={{ color: "#1d4ed8" }}>
              {toPersianDigits(summary.excelCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              متصل به درصد سود اختصاصی هر فایل اکسل
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>سایر کالاها (دستی / بدون منبع فعال)</span>
              <AdminIcon name="products" />
            </div>
            <div className="admin-kpi-value" style={{ color: "#6b7280" }}>
              {toPersianDigits((summary.manualCount ?? Math.max(0, summary.totalCatalog - summary.cookmaCount - summary.excelCount - summary.otherSitesCount)).toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              جمع چهار دسته بالا برابر کل کاتالوگ است
            </div>
          </article>
        </section>
      ) : null}

      {notice ? (
        <div
          className="admin-demo-notice"
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            background: "#ecfdf5",
            borderColor: "#6ee7b7",
            color: "#065f46",
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            className="admin-button secondary"
            onClick={() => setNotice(null)}
          >
            بستن
          </button>
        </div>
      ) : null}

      {/* Main Catalog Studio Card */}
      <section className="admin-card">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>
              مدیریت کامل محصولات، تصاویر، تخفیف‌ها و منابع اهورا (
              {toPersianDigits(totalFiltered.toLocaleString("en-US"))} محصول)
            </h2>
            <p>
              ویرایش تکی و گروهی تصاویر محصول، قیمت عادی، تخفیف واقعی و صوری (نمایشی)، موجودی انبار و درصد سود اختصاصی کوکما / سایت دیگر / لیست اکسل
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button type="button" className="admin-button" onClick={openCreateModal}>
              + افزودن محصول جدید
            </button>
            <Link className="admin-button secondary" href="/admin/pricing-tools">
              ابزارهای قیمت‌گذاری و تخفیف (پنل جداگانه)
            </Link>
            <Link className="admin-button secondary" href="/admin/catalog-jobs">
              درون‌ریزی اکسل و درصد سود لیست‌ها
            </Link>
          </div>
        </header>

        <div className="admin-card-body">
          {/* Search & Filters */}
          <div className="admin-products-filters-grid">
            <input
              type="search"
              className="admin-settings-search"
              placeholder="جستجو با نام قطعه، کد فنی (SKU)، مدل موتور، برند یا کد هش کوکما..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="admin-settings-search"
              value={sourceType}
              onChange={(e) => {
                setSourceType(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">همه منابع قیمت‌گذاری</option>
              <option value="cookma">منبع: کوکما (Cookma)</option>
              <option value="excel">منبع: لیست‌های اکسل (هانی موتور و...)</option>
              <option value="other_sites">منبع: سایت‌های همکار دیگر</option>
              <option value="manual">سایر (دستی / بدون منبع فعال)</option>
              <option value="discounted">فقط کالاهای دارای تخفیف ویژه</option>
            </select>
            <select
              className="admin-settings-search"
              value={stockStatus}
              onChange={(e) => {
                setStockStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">همه وضعیت‌های انبار</option>
              <option value="in_stock">فقط موجود در انبار</option>
              <option value="out_of_stock">فقط ناموجود</option>
            </select>
            <select
              className="admin-settings-search"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="id_desc">مرتب‌سازی: جدیدترین شناسه</option>
              <option value="price_desc">بیشترین قیمت</option>
              <option value="price_asc">کمترین قیمت</option>
              <option value="stock_desc">بیشترین موجودی</option>
              <option value="name_asc">حروف الفبا (نام قطعه)</option>
            </select>
          </div>

          {/* Bulk Operations Bar */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              padding: "10px 14px",
              marginBottom: "14px",
              borderRadius: "12px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <strong style={{ fontSize: "11px" }}>
                عملیات گروهی و تخفیف همگانی (
                {selectedIds.length > 0
                  ? `${toPersianDigits(selectedIds.length)} محصول انتخاب‌شده`
                  : "روی تمام محصولات فیلترشده"}
                ):
              </strong>
              <select
                className="admin-inline-input"
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
              >
                <option value="apply_fake_discount_percent">
                  اعمال تخفیف صوری / نمایشی بدون کاهش قیمت فروش (%)
                </option>
                <option value="apply_discount_percent">
                  اعمال تخفیف واقعی فروش ویژه با کاهش قیمت (%)
                </option>
                <option value="clear_discount">حذف تخفیف (واقعی و صوری) و بازگشت به قیمت عادی</option>
                <option value="apply_markup_percent">تغییر درصد سود منبع و بازمحاسبه قیمت (%)</option>
                <option value="increase_price_percent">افزایش/کاهش درصدی قیمت عادی (%)</option>
                <option value="set_in_stock">تبدیل وضعیت به «موجود در انبار»</option>
                <option value="set_out_of_stock">تبدیل وضعیت به «ناموجود»</option>
              </select>
              {bulkAction !== "clear_discount" &&
              bulkAction !== "set_in_stock" &&
              bulkAction !== "set_out_of_stock" ? (
                <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <input
                    type="number"
                    className="admin-inline-input"
                    style={{ width: "84px", direction: "ltr", textAlign: "center" }}
                    value={bulkValue}
                    onChange={(e) => setBulkValue(e.target.value)}
                  />
                  <span style={{ fontSize: "11px", fontWeight: 700 }}>٪</span>
                </div>
              ) : null}
              <button
                type="button"
                className="admin-button"
                disabled={bulkBusy}
                onClick={runBulkOperation}
              >
                {bulkBusy ? "در حال اعمال..." : "اجرای عملیات گروهی"}
              </button>
            </div>
            <div style={{ fontSize: "10px", color: "#64748b" }}>
              صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
            </div>
          </div>

          {/* Products Table */}
          <div className="admin-table-wrap">
            <table className="admin-table admin-products-responsive-table">
              <thead>
                <tr>
                  <th style={{ width: "32px" }}>
                    <input
                      type="checkbox"
                      checked={items.length > 0 && selectedIds.length === items.length}
                      onChange={toggleSelectAll}
                      aria-label="انتخاب همه محصولات این صفحه"
                    />
                  </th>
                  <th>تصویر محصول</th>
                  <th>شناسه / کد فنی</th>
                  <th>نام قطعه و مدل موتور</th>
                  <th>منبع و سود درصد</th>
                  <th>قیمت قبل از تخفیف</th>
                  <th>تخفیف / قیمت فروش</th>
                  <th>وضعیت انبار</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {loading && items.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "28px" }}>
                      در حال بارگذاری کاتالوگ واقعی محصولات...
                    </td>
                  </tr>
                ) : (
                  items.map((product) => {
                    const isQuick = quickEditId === product.id;
                    const markupVal =
                      product.sourceType === "excel"
                        ? (product.excelMarkupPercent ?? 15)
                        : product.sourceType === "other_sites"
                          ? (product.otherSiteMarkupPercent ?? 20)
                          : (product.cookmaMarkupPercent ?? 40);
                    const hasCustomImage =
                      Boolean(product.imageUrl) && product.imageUrl !== "/shiftery-logo.png";

                    return (
                      <tr key={product.id}>
                        <td data-label="انتخاب">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(product.id)}
                            onChange={() => toggleSelectOne(product.id)}
                            aria-label={`انتخاب ${product.name}`}
                          />
                        </td>
                        <td data-label="تصویر محصول">
                          <div className="admin-product-thumb-cell">
                            <img
                              src={product.imageUrl || "/shiftery-logo.png"}
                              alt={product.name}
                              className="admin-product-thumb-img"
                              loading="lazy"
                            />
                            <div className="admin-product-thumb-actions">
                              <label className="admin-mini-pic-btn" title="افزودن یا تغییر عکس">
                                + عکس
                                <input
                                  type="file"
                                  accept="image/*"
                                  style={{ display: "none" }}
                                  onChange={(e) =>
                                    void handleQuickAddRowPicture(product, e.target.files)
                                  }
                                />
                              </label>
                              {hasCustomImage ? (
                                <button
                                  type="button"
                                  className="admin-mini-pic-btn danger"
                                  onClick={() => void handleQuickRemoveRowPicture(product)}
                                  title="حذف تصویر محصول"
                                >
                                  حذف عکس
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td data-label="شناسه / کد فنی">
                          <div>
                            <div className="admin-order-id">#{product.id}</div>
                            <div style={{ fontSize: "9px", color: "#64748b", marginTop: "2px" }}>
                              {product.sku}
                            </div>
                          </div>
                        </td>
                        <td data-label="نام قطعه و مدل" style={{ maxWidth: "280px" }}>
                          <div>
                            <strong
                              style={{
                                fontSize: "11px",
                                display: "block",
                                lineHeight: 1.5,
                              }}
                            >
                              {product.name}
                            </strong>
                            <span style={{ fontSize: "9px", color: "#64748b", display: "block" }}>
                              دسته: {product.category} · مدل: {product.bikeModel}
                            </span>
                          </div>
                        </td>
                        <td data-label="منبع و سود">
                          <div>
                            <span className={`admin-source-badge ${product.sourceType}`}>
                              {sourceLabel(product.sourceType)} (سود ٪{toPersianDigits(markupVal)})
                            </span>
                            {product.excelFilename ? (
                              <div
                                style={{
                                  fontSize: "9px",
                                  color: "#047857",
                                  marginTop: "3px",
                                  maxWidth: "180px",
                                  whiteSpace: "normal",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {product.excelFilename}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td data-label="قیمت عادی">
                          {isQuick ? (
                            <input
                              type="number"
                              className="admin-inline-input"
                              style={{ width: "110px", direction: "ltr" }}
                              value={quickRegPrice}
                              onChange={(e) => {
                                const v = e.target.value;
                                setQuickRegPrice(v);
                                const reg = Number(v) || 0;
                                const sale = Number(quickSalePrice) || 0;
                                if (sale > 0 && reg > 0) setQuickDiscountPct(quickPctFromSale(reg, sale));
                              }}
                            />
                          ) : (
                            <span
                              style={{
                                textDecoration:
                                  product.salePriceToman &&
                                  product.salePriceToman < product.regularPriceToman
                                    ? "line-through"
                                    : "none",
                                color:
                                  product.salePriceToman &&
                                  product.salePriceToman < product.regularPriceToman
                                    ? "#94a3b8"
                                    : "#0f172a",
                              }}
                            >
                              {formatPriceToman(product.regularPriceToman)}
                            </span>
                          )}
                        </td>
                        <td data-label="تخفیف / قیمت فروش">
                          {isQuick ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                <input
                                  type="number"
                                  min={0}
                                  className="admin-inline-input"
                                  style={{ width: "110px", direction: "ltr" }}
                                  placeholder="قیمت تخفیف"
                                  value={quickSalePrice}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    setQuickSalePrice(v);
                                    const reg = Number(quickRegPrice) || 0;
                                    const sale = Number(v) || 0;
                                    setQuickDiscountPct(quickPctFromSale(reg, sale));
                                  }}
                                />
                                <span>تومان</span>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                <input
                                  type="number"
                                  min={0}
                                  max={90}
                                  className="admin-inline-input"
                                  style={{ width: "64px", direction: "ltr" }}
                                  value={quickDiscountPct}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    setQuickDiscountPct(v);
                                    const reg = Number(quickRegPrice) || 0;
                                    const pct = Number(v) || 0;
                                    setQuickSalePrice(quickSaleFromPct(reg, pct));
                                  }}
                                />
                                <span>٪ (خودکار)</span>
                              </div>
                            </div>
                          ) : product.salePriceToman &&
                            product.salePriceToman < product.regularPriceToman ? (
                            <div>
                              <strong style={{ color: "#059669", display: "block" }}>
                                {formatPriceToman(product.salePriceToman)}
                              </strong>
                              <span className="admin-discount-badge">
                                ٪{toPersianDigits(product.discountPercent)}{" "}
                                {product.discountMode === "fake" ? "تخفیف صوری" : "تخفیف ویژه"}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: "#94a3b8", fontSize: "9px" }}>بدون تخفیف</span>
                          )}
                        </td>
                        <td data-label="وضعیت انبار">
                          {isQuick ? (
                            <select
                              className="admin-inline-input"
                              value={quickStock}
                              onChange={(e) => setQuickStock(e.target.value)}
                            >
                              <option value="in_stock">موجود در انبار</option>
                              <option value="out_of_stock">ناموجود</option>
                            </select>
                          ) : (
                            <span
                              className={
                                "admin-status " +
                                (product.stockStatus === "in_stock" ? "blue" : "amber")
                              }
                            >
                              {product.stockStatus === "in_stock"
                                ? `موجود (${toPersianDigits(product.quantity)})`
                                : "ناموجود"}
                            </span>
                          )}
                        </td>
                        <td data-label="عملیات">
                          <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                            {isQuick ? (
                              <>
                                <button
                                  type="button"
                                  className="admin-button"
                                  style={{ minHeight: "28px", padding: "4px 9px" }}
                                  onClick={() => saveQuickEdit(product)}
                                >
                                  ذخیره
                                </button>
                                <button
                                  type="button"
                                  className="admin-button secondary"
                                  style={{ minHeight: "28px", padding: "4px 9px" }}
                                  onClick={() => setQuickEditId(null)}
                                >
                                  لغو
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="admin-button"
                                  style={{ minHeight: "28px", padding: "4px 9px" }}
                                  onClick={() => openEditModal(product)}
                                >
                                  ویرایش کامل و عکس
                                </button>
                                <button
                                  type="button"
                                  className="admin-button secondary"
                                  style={{ minHeight: "28px", padding: "4px 9px" }}
                                  onClick={() => startQuickEdit(product)}
                                >
                                  ویرایش سریع
                                </button>
                                <Link
                                  href={`/product/${encodeURIComponent(product.slug)}`}
                                  target="_blank"
                                  className="admin-button secondary"
                                  style={{ minHeight: "28px", padding: "4px 9px" }}
                                >
                                  نمایش ↗
                                </Link>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
              marginTop: "14px",
              paddingTop: "12px",
              borderTop: "1px solid #edf0f5",
            }}
          >
            <button
              type="button"
              className="admin-button secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              صفحه قبلی
            </button>
            <span style={{ fontSize: "11px", color: "#475467" }}>
              صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)} (مجموع{" "}
              {toPersianDigits(totalFiltered.toLocaleString("en-US"))} قطعه)
            </span>
            <button
              type="button"
              className="admin-button secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              صفحه بعدی
            </button>
          </div>
        </div>
      </section>

      {/* Full 1:1 Product, Picture Gallery & Ahura Source Metabox Modal */}
      {editingProduct ? (
        <div
          className="admin-studio-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="ویرایشگر کامل محصول"
        >
          <div className="admin-studio-modal">
            <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div>
                <h2>
                  {isCreatingNew
                    ? "افزودن محصول جدید به کاتالوگ"
                    : `ویرایش کامل محصول #${editingProduct.id}: ${editingProduct.name}`}
                </h2>
                <p>
                  مدیریت گالری تصاویر (آپلود یا حذف عکس)، قیمت عادی، تخفیف واقعی یا صوری، موجودی انبار و متاباکس قیمت اهورا
                </p>
              </div>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setEditingProduct(null)}
              >
                بستن ✕
              </button>
            </header>

            <form className="admin-local-form-body" onSubmit={handleSaveProduct}>
              {/* Multi-Image Gallery Manager Box */}
              <div
                style={{
                  marginBottom: "16px",
                  padding: "14px",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginBottom: "10px",
                  }}
                >
                  <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                    مدیریت تصاویر محصول (افزودن عکس از گوشی/کامپیوتر، لینک مستقیم و حذف عکس‌ها)
                  </strong>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <label className="admin-button" style={{ minHeight: "32px", cursor: "pointer" }}>
                      + آپلود عکس از دستگاه
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        style={{ display: "none" }}
                        onChange={(e) => void handleModalUploadFiles(e.target.files)}
                      />
                    </label>
                    <button
                      type="button"
                      className="admin-button secondary"
                      style={{ minHeight: "32px", color: "#b91c1c", borderColor: "#fecaca" }}
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          imageUrl: "/shiftery-logo.png",
                          galleryUrls: [],
                          clearImage: true,
                        })
                      }
                    >
                      حذف همه عکس‌های این محصول
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <input
                    style={{
                      flex: 1,
                      minWidth: "200px",
                      minHeight: "36px",
                      padding: "6px 10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      direction: "ltr",
                      fontSize: "11px",
                    }}
                    placeholder="https://... آدرس تصویر جدید برای افزودن به گالری"
                    value={newGalleryUrlInput}
                    onChange={(e) => setNewGalleryUrlInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="admin-button secondary"
                    style={{ minHeight: "36px" }}
                    onClick={handleModalAddGalleryUrl}
                  >
                    + افزودن لینک تصویر
                  </button>
                </div>

                <div className="admin-gallery-grid">
                  {(Array.isArray(editingProduct.galleryUrls) &&
                  editingProduct.galleryUrls.length > 0
                    ? editingProduct.galleryUrls
                    : editingProduct.imageUrl &&
                        editingProduct.imageUrl !== "/shiftery-logo.png"
                      ? [editingProduct.imageUrl]
                      : []
                  ).map((imgUrl, idx) => {
                    const isPrimary = editingProduct.imageUrl === imgUrl;
                    return (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className={`admin-gallery-item ${isPrimary ? "is-primary" : ""}`}
                      >
                        <img src={imgUrl} alt={`تصویر ${idx + 1}`} />
                        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="admin-mini-pic-btn"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                imageUrl: imgUrl,
                                clearImage: false,
                              })
                            }
                          >
                            {isPrimary ? "★ تصویر اصلی" : "انتخاب اصلی"}
                          </button>
                          <button
                            type="button"
                            className="admin-mini-pic-btn danger"
                            onClick={() => handleModalRemoveGalleryImage(imgUrl)}
                          >
                            حذف عکس
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="admin-local-fields">
                <label className="admin-local-field">
                  <span className="admin-local-label">نام کامل قطعه</span>
                  <input
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                  />
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">کد فنی (SKU)</span>
                  <input
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }
                  />
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">
                    نامک (Slug) | حفظ خودکار برای جلوگیری از آسیب به سئو
                  </span>
                  <input
                    value={editingProduct.slug}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, slug: e.target.value })
                    }
                  />
                </label>

                <div className="admin-local-field" style={{ gridColumn: "1 / -1" }}>
                  <span className="admin-local-label">دسته‌بندی‌ها (چند انتخابی؛ محصول در صفحه همه دسته‌های انتخابی نمایش داده می‌شود)</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
                    {(editingProduct.categorySlugs || []).map((slug) => {
                      const opt = categoryOptions.find((c) => c.slug === slug);
                      return (
                        <span key={slug} style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "999px", padding: "3px 10px", fontSize: "12px" }}>
                          {opt?.name || slug}
                          <button type="button" onClick={() => removeCategorySlug(slug)} style={{ border: 0, background: "transparent", cursor: "pointer", color: "#dc2626", fontWeight: 700 }} aria-label={`حذف ${slug}`}>×</button>
                        </span>
                      );
                    })}
                    {(editingProduct.categorySlugs || []).length === 0 && <span style={{ fontSize: "12px", color: "#64748b" }}>هنوز دسته‌ای انتخاب نشده است.</span>}
                  </div>
                  <input
                    list="shifter-category-options"
                    value={categoryPicker}
                    placeholder="جستجوی دسته‌بندی و انتخاب (مثلا بلک فرایدی)"
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategoryPicker(val);
                      const opt = categoryOptions.find((c) => c.name === val || c.slug === val);
                      if (opt) addCategorySlug(opt.slug);
                    }}
                  />
                  <datalist id="shifter-category-options">
                    {categoryOptions.map((c) => (
                      <option key={c.slug} value={c.name}>{c.slug}</option>
                    ))}
                  </datalist>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    <input style={{ flex: 1, minWidth: "140px" }} placeholder="نام دسته جدید (مثلا بلک فرایدی)" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                    <input style={{ flex: 1, minWidth: "140px" }} placeholder="نامک انگلیسی (مثلا black-friday)" value={newCatSlug} onChange={(e) => setNewCatSlug(e.target.value)} />
                    <button type="button" className="admin-button" disabled={newCatBusy} onClick={() => void createCategory()}>
                      {newCatBusy ? "در حال ساخت..." : "ساخت دسته‌بندی جدید"}
                    </button>
                  </div>
                </div>

                <label className="admin-local-field">
                  <span className="admin-local-label">برند / سازنده (انتخاب از برندهای موجود یا تایپ برند جدید)</span>
                  <input
                    list="shifter-brand-options"
                    value={editingProduct.brand}
                    placeholder="مثلا هوندا / کوکما، یا نام برند جدید"
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                  />
                  <datalist id="shifter-brand-options">
                    {brandOptions.map((b) => (
                      <option key={b.name} value={b.name}>{`${b.name} (${b.count} کالا)`}</option>
                    ))}
                  </datalist>
                  <span style={{ fontSize: "11px", opacity: 0.7, marginTop: "4px", display: "block" }}>
                    برای افزودن برند جدید کافی است نام آن را تایپ کنید؛ با ذخیره محصول ثبت می‌شود و در فهرست برندها ظاهر می‌گردد.
                  </span>
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">کشور سازنده (با پرچم در فروشگاه نمایش داده می‌شود)</span>
                  <select
                    value={editingProduct.country ?? ""}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, country: e.target.value })
                    }
                  >
                    <option value="">نامشخص (بدون نمایش پرچم)</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.label} value={c.label}>{`${c.flag} ${c.label}`}</option>
                    ))}
                  </select>
                  <span style={{ fontSize: "11px", opacity: 0.7, marginTop: "4px", display: "block" }}>
                    کشور واقعی سازنده را انتخاب کنید؛ اگر نامشخص است گزینه اول را بگذارید تا پرچم اشتباه نمایش داده نشود.
                  </span>
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">مدل موتور سیکلت سازگار</span>
                  <input
                    value={editingProduct.bikeModel}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, bikeModel: e.target.value })
                    }
                  />
                </label>

                <div className="admin-local-field" style={{ gridColumn: "1 / -1" }}>
                  <span className="admin-local-label">درصد سود منبع (هر زمان قابل تغییر است؛ هنگام ذخیره به اسکرپر هم منتقل می‌شود)</span>
                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
                      کوکما ٪
                      <input type="number" min={0} max={500} style={{ width: "80px" }} value={editingProduct.cookmaMarkupPercent ?? ""} onChange={(e) => setEditingProduct({ ...editingProduct, cookmaMarkupPercent: e.target.value.trim() === "" ? null : Number(e.target.value) })} />
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
                      سایت دیگر ٪
                      <input type="number" min={0} max={500} style={{ width: "80px" }} value={editingProduct.otherSiteMarkupPercent ?? ""} onChange={(e) => setEditingProduct({ ...editingProduct, otherSiteMarkupPercent: e.target.value.trim() === "" ? null : Number(e.target.value) })} />
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px" }}>
                      لیست اکسل ٪
                      <input type="number" min={0} max={500} style={{ width: "80px" }} value={editingProduct.excelMarkupPercent ?? ""} onChange={(e) => setEditingProduct({ ...editingProduct, excelMarkupPercent: e.target.value.trim() === "" ? null : Number(e.target.value) })} />
                    </label>
                  </div>
                </div>

                {/* Pricing & Real vs Fake Discounts */}
                <label className="admin-local-field">
                  <span className="admin-local-label">
                    نوع تخفیف (واقعی یا صوری / نمایشی)
                  </span>
                  <select
                    value={editingProduct.discountMode || "real"}
                    onChange={(e) => {
                      const mode = e.target.value;
                      const pct = editingProduct.discountPercent || 0;
                      if (mode === "fake" && pct > 0) {
                        const basePayable =
                          editingProduct.salePriceToman ||
                          editingProduct.priceToman ||
                          editingProduct.regularPriceToman;
                        const fakeReg =
                          Math.ceil(basePayable / (1 - pct / 100) / 1000) * 1000;
                        setEditingProduct({
                          ...editingProduct,
                          discountMode: "fake",
                          regularPriceToman: fakeReg,
                          salePriceToman: basePayable,
                          priceToman: basePayable,
                        });
                      } else {
                        setEditingProduct({
                          ...editingProduct,
                          discountMode: mode,
                        });
                      }
                    }}
                  >
                    <option value="real">تخفیف واقعی (کاهش قیمت فروش از قیمت عادی)</option>
                    <option value="fake">
                      تخفیف صوری / نمایشی (حفظ قیمت فروش و افزایش قیمت خط‌خورده قبل از تخفیف)
                    </option>
                  </select>
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">
                    قیمت قبل از تخفیف / عادی (تومان)
                  </span>
                  <input
                    type="number"
                    min={0}
                    style={{ direction: "ltr" }}
                    value={editingProduct.regularPriceToman}
                    onChange={(e) => {
                      const reg = Number(e.target.value) || 0;
                      setEditingProduct({
                        ...editingProduct,
                        regularPriceToman: reg,
                        priceToman:
                          editingProduct.salePriceToman &&
                          editingProduct.salePriceToman < reg
                            ? editingProduct.salePriceToman
                            : reg,
                      });
                    }}
                  />
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">
                    درصد تخفیف فروش ویژه (۰ تا ۸۵ درصد)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={85}
                    style={{ direction: "ltr" }}
                    value={editingProduct.discountPercent}
                    onChange={(e) => {
                      const pct = Math.max(0, Math.min(85, Number(e.target.value) || 0));
                      if ((editingProduct.discountMode || "real") === "fake") {
                        const payable =
                          editingProduct.salePriceToman ||
                          editingProduct.priceToman ||
                          editingProduct.regularPriceToman;
                        const inflatedReg =
                          pct > 0 && payable > 0
                            ? Math.ceil(payable / (1 - pct / 100) / 1000) * 1000
                            : payable;
                        setEditingProduct({
                          ...editingProduct,
                          discountPercent: pct,
                          regularPriceToman: inflatedReg,
                          salePriceToman: pct > 0 ? payable : null,
                          priceToman: payable,
                        });
                      } else {
                        const sale =
                          pct > 0 && editingProduct.regularPriceToman > 0
                            ? Math.ceil(
                                (editingProduct.regularPriceToman * (1 - pct / 100)) / 1000,
                              ) * 1000
                            : null;
                        setEditingProduct({
                          ...editingProduct,
                          discountPercent: pct,
                          salePriceToman: sale,
                          priceToman: sale ?? editingProduct.regularPriceToman,
                        });
                      }
                    }}
                  />
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">
                    قیمت تخفیف / قیمت فروش (تومان | خالی برای بدون تخفیف)
                  </span>
                  <input
                    type="number"
                    min={0}
                    style={{ direction: "ltr" }}
                    value={editingProduct.salePriceToman ?? ""}
                    placeholder="مثلا ۱۵٬۰۰۰٬۰۰۰"
                    onChange={(e) => {
                      const val = e.target.value.trim()
                        ? Number(e.target.value)
                        : null;
                      const pct =
                        val &&
                        editingProduct.regularPriceToman > 0 &&
                        val < editingProduct.regularPriceToman
                          ? Math.round(
                              ((editingProduct.regularPriceToman - val) /
                                editingProduct.regularPriceToman) *
                                100,
                            )
                          : 0;
                      setEditingProduct({
                        ...editingProduct,
                        salePriceToman: val,
                        discountPercent: pct,
                        priceToman: val ?? editingProduct.regularPriceToman,
                      });
                    }}
                  />
                </label>

                <p style={{ margin: "0 0 10px", fontSize: 12, color: "#475569" }}>
                  کافی است «قیمت عادی» و «قیمت تخفیف» را وارد کنید (مثلا ۲۰٬۰۰۰٬۰۰۰ و ۱۵٬۰۰۰٬۰۰۰)؛ درصد تخفیف به‌صورت خودکار محاسبه می‌شود و نیازی به وارد کردن درصد نیست.
                </p>

                <label className="admin-local-field">
                  <span className="admin-local-label">وضعیت موجودی انبار</span>
                  <select
                    value={editingProduct.stockStatus}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockStatus: e.target.value,
                      })
                    }
                  >
                    <option value="in_stock">موجود در انبار (قابل خرید)</option>
                    <option value="out_of_stock">ناموجود</option>
                  </select>
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">تعداد موجودی انبار</span>
                  <input
                    type="number"
                    min={0}
                    style={{ direction: "ltr" }}
                    value={editingProduct.quantity}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        quantity: Number(e.target.value) || 0,
                      })
                    }
                  />
                </label>
              </div>

              {/* Price change history box: when / before / after / source.
                  The legacy WordPress source/hash settings stay available but
                  collapsed (Author: @mabae / ahura). */}
              <div
                style={{
                  marginTop: "16px",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "14px",
                  background: "#f8fafc",
                }}
              >
                <strong style={{ display: "block", marginBottom: "10px" }}>
                  تاریخچه تغییر قیمت
                </strong>
                {priceHistoryLoading ? (
                  <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                    در حال بارگذاری تاریخچه...
                  </p>
                ) : priceHistory.length === 0 ? (
                  <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                    هنوز تغییر قیمتی برای این محصول ثبت نشده است.
                  </p>
                ) : (
                  <div
                    style={{
                      maxHeight: "230px",
                      overflowY: "auto",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      background: "#fff",
                    }}
                  >
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead>
                        <tr style={{ background: "#f1f5f9" }}>
                          <th style={{ padding: "6px 8px", textAlign: "right" }}>زمان</th>
                          <th style={{ padding: "6px 8px", textAlign: "right" }}>قیمت قبلی</th>
                          <th style={{ padding: "6px 8px", textAlign: "right" }}>قیمت جدید</th>
                          <th style={{ padding: "6px 8px", textAlign: "right" }}>منبع تغییر</th>
                        </tr>
                      </thead>
                      <tbody>
                        {priceHistory.map((h, i) => (
                          <tr key={`${h.recordedAt}-${i}`} style={{ borderTop: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "5px 8px", whiteSpace: "nowrap" }} dir="ltr">
                              {toPersianDigits(h.jalali || h.recordedAt.slice(0, 16))}
                            </td>
                            <td style={{ padding: "5px 8px", whiteSpace: "nowrap" }}>
                              {formatPriceToman(h.oldPriceToman)}
                            </td>
                            <td
                              style={{
                                padding: "5px 8px",
                                whiteSpace: "nowrap",
                                fontWeight: 700,
                                color: h.newPriceToman > h.oldPriceToman ? "#b91c1c" : "#0f766e",
                              }}
                            >
                              {formatPriceToman(h.newPriceToman)}
                            </td>
                            <td style={{ padding: "5px 8px" }}>{h.eventFa}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    marginTop: "10px",
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <label style={{ fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                    درصد سود کوکما:
                    <input
                      type="number"
                      min={0}
                      max={500}
                      step={0.1}
                      style={{ direction: "ltr", width: "76px" }}
                      value={editingProduct.cookmaMarkupPercent ?? ""}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          cookmaMarkupPercent: e.target.value.trim()
                            ? Math.max(0, Math.min(500, Number(e.target.value) || 0))
                            : null,
                        })
                      }
                    />
                  </label>
                  {!isCreatingNew ? (
                    <>
                      <button
                        type="button"
                        className="admin-button"
                        disabled={refreshingLiveCookma}
                        onClick={() => handleLiveCookmaRefresh(editingProduct.id)}
                      >
                        {refreshingLiveCookma
                          ? "در حال دریافت قیمت زنده از کوکما..."
                          : "بروزرسانی زنده از کوکما"}
                      </button>
                      <button
                        type="button"
                        className="admin-button secondary"
                        onClick={() =>
                          handleRefreshSourcePrice(
                            editingProduct.id,
                            (editingProduct.sourceType === "excel"
                              ? "excel"
                              : editingProduct.sourceType === "other_sites"
                                ? "other_sites"
                                : "cookma") as "cookma" | "other_sites" | "excel",
                            editingProduct.sourceType === "excel"
                              ? editingProduct.excelMarkupPercent
                              : editingProduct.sourceType === "other_sites"
                                ? editingProduct.otherSiteMarkupPercent
                                : editingProduct.cookmaMarkupPercent,
                          )
                        }
                      >
                        اعمال سود روی قیمت پایه
                      </button>
                    </>
                  ) : null}
                </div>

                {!isCreatingNew ? (
                  <details style={{ marginTop: "10px" }}>
                    <summary style={{ fontSize: "12px", cursor: "pointer", color: "#64748b" }}>
                      تنظیمات پیشرفته منبع قیمت (هش کوکما، شناسه پایدار، لینک سایت دیگر)
                    </summary>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                        gap: "10px",
                        marginTop: "10px",
                      }}
                    >
                      <label className="admin-local-field">
                        <span className="admin-local-label">نوع منبع قیمت</span>
                        <select
                          value={editingProduct.sourceType || "cookma"}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, sourceType: e.target.value })
                          }
                        >
                          <option value="cookma">کوکما (اسکرپر مستقیم)</option>
                          <option value="excel">لیست اکسل (هانی موتور)</option>
                          <option value="other_sites">سایت‌های همکار</option>
                          <option value="manual">دستی (بدون منبع)</option>
                        </select>
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">هش کوکما (md5 عنوان محصول در کوکما)</span>
                        <input
                          type="text"
                          dir="ltr"
                          placeholder="هش محصول در فایل کوکما"
                          value={editingProduct.cookmaHashId || ""}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, cookmaHashId: e.target.value })
                          }
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">شناسه پایدار کوکما (خودکار)</span>
                        <input
                          type="text"
                          dir="ltr"
                          readOnly
                          value={editingProduct.cookmaSourceId || ""}
                          placeholder="پس از اولین همگام‌سازی پر می‌شود"
                          style={{ background: "#f1f5f9", color: "#475569" }}
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">نام مرجع هش کوکما</span>
                        <input
                          type="text"
                          readOnly
                          value={editingProduct.cookmaMatchedName || ""}
                          placeholder="هنوز همگام‌سازی نشده"
                          style={{ background: "#f1f5f9", color: "#475569" }}
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">قیمت پایه تامین‌کننده (تومان)</span>
                        <input
                          type="number"
                          min={0}
                          style={{ direction: "ltr" }}
                          value={editingProduct.cookmaBaseToman || 0}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              cookmaBaseToman: Number(e.target.value) || 0,
                            })
                          }
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">لینک محصول در سایت دیگر</span>
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://example.com/product/..."
                          value={editingProduct.otherSiteLink || ""}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, otherSiteLink: e.target.value })
                          }
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">درصد سود سایت دیگر (۰ تا ۵۰۰)</span>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          step={0.1}
                          style={{ direction: "ltr" }}
                          value={editingProduct.otherSiteMarkupPercent ?? ""}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              otherSiteMarkupPercent: e.target.value.trim()
                                ? Math.max(0, Math.min(500, Number(e.target.value) || 0))
                                : null,
                            })
                          }
                        />
                      </label>
                      <label className="admin-local-field">
                        <span className="admin-local-label">درصد سود لیست اکسل (۰ تا ۵۰۰)</span>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          step={0.1}
                          style={{ direction: "ltr" }}
                          value={editingProduct.excelMarkupPercent ?? ""}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              excelMarkupPercent: e.target.value.trim()
                                ? Math.max(0, Math.min(500, Number(e.target.value) || 0))
                                : null,
                            })
                          }
                        />
                      </label>
                    </div>
                    <p style={{ margin: "8px 0 0", fontSize: "12px", color: "#64748b" }}>
                      آخرین ویرایش: {editingProduct.updatedAt ? toPersianDigits(editingProduct.updatedAt) : "-"}
                      {" | "}
                      آخرین بروزرسانی اسکرپر:{" "}
                      {editingProduct.sourceUpdatedAt ? toPersianDigits(editingProduct.sourceUpdatedAt) : "-"}
                    </p>
                    <p style={{ margin: "8px 0 0", fontSize: "11px", color: "#94a3b8" }}>
                      هش قدیمی برای سازگاری نگه داشته می‌شود؛ شناسه پایدار مبنای همگام‌سازی خودکار است.
                      تغییر هش/لینک/درصد سود هنگام ذخیره به اسکرپر نیز منتقل می‌شود.
                    </p>
                  </details>
                ) : null}
              </div>

              <label className="admin-local-field" style={{ marginTop: "14px" }}>
                <span className="admin-local-label">توضیحات فنی محصول</span>
                <textarea
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                />
              </label>

              {/* WordPress-style attributes + variations. Author: @mabae / ahura */}
              <div className="admin-local-field" style={{ marginTop: "14px" }}>
                <span className="admin-local-label">ویژگی‌ها (Attributes)</span>
                {(editingProduct.attributes || []).map((attr, ai) => (
                  <div key={ai} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, marginBottom: 8 }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <input
                        style={{ flex: 1, minWidth: 140 }}
                        placeholder="نام ویژگی (مثلا رنگ)"
                        value={attr.name}
                        onChange={(e) => {
                          const attrs = [...(editingProduct.attributes || [])];
                          attrs[ai] = { ...attr, name: e.target.value };
                          setEditingProduct({ ...editingProduct, attributes: attrs });
                        }}
                      />
                      <input
                        style={{ flex: 2, minWidth: 200 }}
                        placeholder="مقدارها با | جدا کنید (قرمز|آبی)"
                        value={attr.values.join("|")}
                        onChange={(e) => {
                          const attrs = [...(editingProduct.attributes || [])];
                          attrs[ai] = { ...attr, values: e.target.value.split("|").map((s) => s.trim()).filter(Boolean) };
                          setEditingProduct({ ...editingProduct, attributes: attrs });
                        }}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 14, marginTop: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        <input
                          type="checkbox"
                          checked={attr.forVariations}
                          onChange={(e) => {
                            const attrs = [...(editingProduct.attributes || [])];
                            attrs[ai] = { ...attr, forVariations: e.target.checked };
                            setEditingProduct({ ...editingProduct, attributes: attrs });
                          }}
                        />
                        استفاده برای متغیرها
                      </label>
                      <label style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        <input
                          type="checkbox"
                          checked={attr.visible}
                          onChange={(e) => {
                            const attrs = [...(editingProduct.attributes || [])];
                            attrs[ai] = { ...attr, visible: e.target.checked };
                            setEditingProduct({ ...editingProduct, attributes: attrs });
                          }}
                        />
                        نمایش در صفحه محصول
                      </label>
                      <button
                        type="button"
                        className="admin-button secondary"
                        style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                        onClick={() => {
                          const attrs = (editingProduct.attributes || []).filter((_, i) => i !== ai);
                          setEditingProduct({ ...editingProduct, attributes: attrs });
                        }}
                      >
                        حذف ویژگی
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="admin-button secondary"
                  onClick={() =>
                    setEditingProduct({
                      ...editingProduct,
                      attributes: [...(editingProduct.attributes || []), { name: "", values: [], forVariations: false, visible: true }],
                    })
                  }
                >
                  + افزودن ویژگی
                </button>
              </div>

              <div className="admin-local-field" style={{ marginTop: "14px" }}>
                <span className="admin-local-label">متغیرها (Variations)</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                  <button type="button" className="admin-button secondary" onClick={generateVariationsFromAttributes}>
                    ساخت متغیرها از ویژگی‌ها
                  </button>
                  <button
                    type="button"
                    className="admin-button secondary"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        productType: "variable",
                        variations: [
                          ...(editingProduct.variations || []),
                          { id: `var-${(editingProduct.variations || []).length + 1}`, options: {}, priceToman: editingProduct.priceToman || 0, regularPriceToman: editingProduct.regularPriceToman || 0, stockStatus: "in_stock", quantity: 0, sku: "", imageUrl: "" },
                        ],
                      })
                    }
                  >
                    + متغیر دستی
                  </button>
                </div>
                {(editingProduct.variations || []).map((v, vi) => (
                  <div key={v.id || vi} style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>
                      {Object.entries(v.options).map(([k, val]) => `${k}: ${val}`).join(" / ") || `متغیر ${vi + 1}`}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <input type="number" style={{ width: 130 }} placeholder="قیمت (تومان)" value={v.priceToman}
                        onChange={(e) => { const vs = [...(editingProduct.variations || [])]; vs[vi] = { ...v, priceToman: Number(e.target.value) || 0 }; setEditingProduct({ ...editingProduct, variations: vs }); }} />
                      <input type="number" style={{ width: 130 }} placeholder="قیمت قبل (تومان)" value={v.regularPriceToman}
                        onChange={(e) => { const vs = [...(editingProduct.variations || [])]; vs[vi] = { ...v, regularPriceToman: Number(e.target.value) || 0 }; setEditingProduct({ ...editingProduct, variations: vs }); }} />
                      <input type="number" style={{ width: 90 }} placeholder="موجودی" value={v.quantity}
                        onChange={(e) => { const vs = [...(editingProduct.variations || [])]; vs[vi] = { ...v, quantity: Number(e.target.value) || 0 }; setEditingProduct({ ...editingProduct, variations: vs }); }} />
                      <select value={v.stockStatus}
                        onChange={(e) => { const vs = [...(editingProduct.variations || [])]; vs[vi] = { ...v, stockStatus: e.target.value }; setEditingProduct({ ...editingProduct, variations: vs }); }}>
                        <option value="in_stock">موجود</option>
                        <option value="out_of_stock">ناموجود</option>
                      </select>
                      <input style={{ width: 110 }} placeholder="SKU" value={v.sku}
                        onChange={(e) => { const vs = [...(editingProduct.variations || [])]; vs[vi] = { ...v, sku: e.target.value }; setEditingProduct({ ...editingProduct, variations: vs }); }} />
                      <button type="button" className="admin-button secondary" style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                        onClick={() => { const vs = (editingProduct.variations || []).filter((_, i) => i !== vi); setEditingProduct({ ...editingProduct, variations: vs, productType: vs.length ? "variable" : "simple" }); }}>
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
                <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
                  نوع محصول:
                  <select
                    value={editingProduct.productType || "simple"}
                    onChange={(e) => setEditingProduct({ ...editingProduct, productType: e.target.value })}
                  >
                    <option value="simple">ساده</option>
                    <option value="variable">متغیر</option>
                  </select>
                </label>
              </div>

              <div className="admin-local-form-footer">
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="submit"
                    className="admin-button"
                    disabled={savingProduct}
                  >
                    {savingProduct
                      ? "در حال ذخیره در کاتالوگ..."
                      : isCreatingNew
                        ? "ایجاد محصول در کاتالوگ"
                        : "ذخیره تغییرات محصول و تخفیف"}
                  </button>
                  <button
                    type="button"
                    className="admin-button secondary"
                    onClick={() => setEditingProduct(null)}
                  >
                    انصراف
                  </button>
                </div>

                {!isCreatingNew ? (
                  <button
                    type="button"
                    className="admin-button secondary"
                    style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                    onClick={() => handleDeleteProduct(editingProduct)}
                  >
                    حذف محصول از کاتالوگ
                  </button>
                ) : null}
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ============================================================================
// REAL MIGRATED ORDERS & PURCHASES STUDIO (/admin/orders)
// ============================================================================

interface OrderSummaryStats {
  totalOrders: number;
  totalRevenueToman: number;
  processedCount?: number;
  processingCount: number;
  shippedCount?: number;
  completedCount: number;
  pendingCount: number;
  refundedCount: number;
  statusCounts?: Record<string, number>;
}

const ALL_ORDER_STATUSES = [
  "پردازش شده",
  "در حال پردازش",
  "در حال بسته بندی",
  "تحویل به پست",
  "ارسال شده",
  "تحویل شده",
  "تکمیل شده",
  "در انتظار بررسی",
  "در انتظار تامین",
  "در انتظار پرداخت",
  "لغو شده",
  "مسترد شده",
  "ناموفق",
] as const;

const QUICK_ORDER_STATUS_TABS = [
  { key: "all", label: "همه سفارش‌ها" },
  { key: "پردازش شده", label: "پردازش شده" },
  { key: "در حال پردازش", label: "در حال پردازش" },
  { key: "در حال بسته بندی", label: "در حال بسته بندی" },
  { key: "تحویل به پست", label: "تحویل به پست" },
  { key: "ارسال شده", label: "ارسال شده" },
  { key: "تحویل شده", label: "تحویل شده" },
  { key: "تکمیل شده", label: "تکمیل شده" },
  { key: "در انتظار بررسی", label: "در انتظار بررسی" },
  { key: "در انتظار تامین", label: "در انتظار تامین" },
  { key: "در انتظار پرداخت", label: "در انتظار پرداخت" },
  { key: "لغو شده", label: "لغو شده" },
  { key: "مسترد شده", label: "مسترد شده" },
  { key: "ناموفق", label: "ناموفق" },
] as const;

interface RealOrderRecord {
  id: string;
  orderNumber?: string;
  customer?: string;
  phone?: string;
  status: string;
  rawStatus?: string;
  statusFa?: string;
  totalToman: number;
  subtotalToman?: number;
  shippingCostToman?: number;
  discountToman?: number;
  couponCode?: string;
  paymentMethod?: string;
  shippingMethod?: string;
  trackingCode?: string;
  adminNote?: string;
  createdAt: string;
  delivery?: {
    recipientName?: string;
    phone?: string;
    province?: string;
    city?: string;
    address?: string;
    postalCode?: string;
  };
  items?: {
    productId?: string;
    name?: string;
    sku?: string;
    quantity?: number;
    unitPriceToman?: number;
    lineTotalToman?: number;
  }[];
}

const ORDER_STATUS_ALIASES: Record<string, string> = {
  processed: "پردازش شده",
  "wc-processed": "پردازش شده",
  "پردازش شده": "پردازش شده",
  processing: "در حال پردازش",
  "wc-processing": "در حال پردازش",
  "در حال پردازش": "در حال پردازش",
  "در حال انجام": "در حال پردازش",
  packing: "در حال بسته بندی",
  "wc-packing": "در حال بسته بندی",
  "در حال بسته بندی": "در حال بسته بندی",
  "در حال بسته‌بندی": "در حال بسته بندی",
  sendpost: "تحویل به پست",
  "wc-sendpost": "تحویل به پست",
  "تحویل به پست": "تحویل به پست",
  shipped: "ارسال شده",
  "wc-shipped": "ارسال شده",
  "ارسال شده": "ارسال شده",
  delivered: "تحویل شده",
  "تحویل شده": "تحویل شده",
  "تحویل داده شده": "تحویل شده",
  completed: "تکمیل شده",
  "wc-completed": "تکمیل شده",
  "تکمیل شده": "تکمیل شده",
  "on-hold": "در انتظار بررسی",
  "wc-on-hold": "در انتظار بررسی",
  "در انتظار بررسی": "در انتظار بررسی",
  waiting: "در انتظار تامین",
  "wc-waiting": "در انتظار تامین",
  "در انتظار تامین": "در انتظار تامین",
  pending: "در انتظار پرداخت",
  "wc-pending": "در انتظار پرداخت",
  "در انتظار پرداخت": "در انتظار پرداخت",
  cancelled: "لغو شده",
  canceled: "لغو شده",
  "wc-cancelled": "لغو شده",
  "wc-canceled": "لغو شده",
  "لغو شده": "لغو شده",
  refunded: "مسترد شده",
  "wc-refunded": "مسترد شده",
  "مسترد شده": "مسترد شده",
  failed: "ناموفق",
  "wc-failed": "ناموفق",
  "ناموفق": "ناموفق",
};

function orderStatusValue(order: Pick<RealOrderRecord, "status" | "rawStatus" | "statusFa">): string {
  for (const candidate of [order.statusFa, order.status, order.rawStatus]) {
    const value = candidate?.trim();
    if (!value) continue;
    const normalized = ORDER_STATUS_ALIASES[value.toLocaleLowerCase()];
    if (normalized) return normalized;
    if (ALL_ORDER_STATUSES.includes(value as (typeof ALL_ORDER_STATUSES)[number])) return value;
  }
  return "";
}

function orderStatusDisplay(order: Pick<RealOrderRecord, "status" | "rawStatus" | "statusFa">): string {
  return orderStatusValue(order) || order.statusFa?.trim() || order.status?.trim() || order.rawStatus?.trim() || "وضعیت ثبت نشده";
}

export function OrderManagementStudio() {
  const [orders, setOrders] = useState<RealOrderRecord[]>([]);
  const [summary, setSummary] = useState<OrderSummaryStats | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<RealOrderRecord | null>(null);
  const [editStatus, setEditStatus] = useState("");
  const [editTracking, setEditTracking] = useState("");
  const [editNote, setEditNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "30",
      });
      if (q.trim()) params.set("q", q.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`${API_BASE}/api/v1/admin/orders?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setOrders(Array.isArray(json.items) ? json.items : []);
        if (json.summary) setSummary(json.summary);
        if (json.pagination) {
          setTotalPages(json.pagination.totalPages || 1);
          setTotalFiltered(json.pagination.totalFiltered || 0);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [page, q, statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openOrderModal = (ord: RealOrderRecord) => {
    setSelectedOrder(ord);
    setEditStatus(orderStatusValue(ord));
    setEditTracking(ord.trackingCode || "");
    setEditNote(ord.adminNote || "");
  };

  const handleQuickStatusChange = async (orderId: string, nextStatus: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(`وضعیت سفارش ${orderId} به «${nextStatus}» تغییر یافت.`);
        await loadOrders();
      }
    } catch {
      setNotice("خطا در بروزرسانی وضعیت سفارش.");
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    if (!editStatus) {
      setNotice("وضعیت سفارش مشخص نیست؛ برای ذخیره، یک وضعیت معتبر انتخاب کنید.");
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/orders/${encodeURIComponent(selectedOrder.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: editStatus,
            trackingCode: editTracking,
            adminNote: editNote,
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setSelectedOrder(null);
        await loadOrders();
      }
    } catch {
      setNotice("خطا در بروزرسانی وضعیت سفارش.");
    }
  };

  return (
    <div className="admin-stack">
      {summary ? (
        <section className="admin-kpis" aria-label="آمار سفارش‌های واقعی">
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>کل سفارش‌های منتقل‌شده و جدید</span>
              <AdminIcon name="orders" />
            </div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.totalOrders.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">سوابق کامل خریدهای واقعی فروشگاه</div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>تحویل و تکمیل‌شده</span>
              <AdminIcon name="shipping" />
            </div>
            <div className="admin-kpi-value" style={{ color: "#059669" }}>
              {toPersianDigits(summary.completedCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              ارسال‌شده: {toPersianDigits((summary.shippedCount ?? 0).toLocaleString("en-US"))} · پردازش‌شده: {toPersianDigits((summary.processedCount ?? 0).toLocaleString("en-US"))} · در حال پردازش: {toPersianDigits(summary.processingCount.toLocaleString("en-US"))}
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>در انتظار پرداخت / بررسی</span>
              <AdminIcon name="payments" />
            </div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.pendingCount.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              لغو/مستردشده: {toPersianDigits(summary.refundedCount.toLocaleString("en-US"))}
            </div>
          </article>
          <article className="admin-kpi">
            <div className="admin-kpi-top">
              <span>مجموع فروش سفارش‌های قطعی</span>
              <AdminIcon name="analytics" />
            </div>
            <div className="admin-kpi-value">
              {formatPriceToman(summary.totalRevenueToman)}
            </div>
            <div className="admin-kpi-foot">بانک سامان (SEP) و باجت‌پی</div>
          </article>
        </section>
      ) : null}

      {notice ? (
        <div
          className="admin-demo-notice"
          style={{
            justifyContent: "space-between",
            alignItems: "center",
            background: "#ecfdf5",
            borderColor: "#6ee7b7",
            color: "#065f46",
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            className="admin-button secondary"
            onClick={() => setNotice(null)}
          >
            بستن
          </button>
        </div>
      ) : null}

      <section className="admin-card">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>
              مدیریت سفارش‌ها و خریدهای واقعی مشتریان (
              {toPersianDigits(totalFiltered.toLocaleString("en-US"))} سفارش)
            </h2>
            <p>
              مشاهده اقلام خریداری‌شده، نشانی کامل گیرنده، تغییر وضعیت سفارش (پردازش شده، در حال پردازش، ارسال شده، تحویل شده و...)، ثبت کد رهگیری و چاپ فاکتور رسمی
            </p>
          </div>
        </header>

        <div className="admin-card-body">
          <div className="admin-pill-tabs" style={{ marginBottom: "12px" }}>
            {QUICK_ORDER_STATUS_TABS.map((tab) => {
              const count =
                tab.key === "all"
                  ? summary?.totalOrders
                  : summary?.statusCounts?.[tab.key] ?? 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  className={`admin-pill-tab ${statusFilter === tab.key ? "is-active" : ""}`}
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                >
                  {tab.label}
                  {typeof count === "number"
                    ? ` (${toPersianDigits(count.toLocaleString("en-US"))})`
                    : ""}
                </button>
              );
            })}
          </div>

          <div className="admin-search-filter-grid">
            <input
              type="search"
              className="admin-settings-search"
              placeholder="جستجو با شماره سفارش (SHF-...)، نام مشتری، شماره موبایل یا شهر..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="admin-settings-search"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">همه وضعیت‌های سفارش</option>
              {ALL_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>شماره سفارش</th>
                  <th>مشتری و موبایل</th>
                  <th>شهر و نشانی</th>
                  <th>اقلام</th>
                  <th>روش پرداخت</th>
                  <th>وضعیت سفارش</th>
                  <th>مبلغ کل</th>
                  <th>تاریخ</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {loading && orders.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "24px" }}>
                      در حال بارگذاری سفارش‌های واقعی...
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => {
                    const recipient =
                      ord.delivery?.recipientName || ord.customer || "مشتری گرامی";
                    const phone = ord.delivery?.phone || ord.phone || "-";
                    const city = ord.delivery?.city || "-";
                    const itemCount = ord.items?.length ?? 1;
                    const statusLabel = orderStatusDisplay(ord);
                    const statusValue = orderStatusValue(ord);

                    return (
                      <tr key={ord.id}>
                        <td className="admin-order-id">{formatPublicOrderNumber(ord.orderNumber, ord.id)}</td>
                        <td>
                          <strong>{recipient}</strong>
                          <div style={{ fontSize: "9px", color: "#64748b" }}>
                            {toPersianDigits(phone)}
                          </div>
                        </td>
                        <td>{city}</td>
                        <td>{toPersianDigits(itemCount)} قلم</td>
                        <td>{ord.paymentMethod || "درگاه سامان (SEP)"}</td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span
                              className={
                                "admin-status " +
                                (statusLabel.includes("تحویل") ||
                                statusLabel.includes("پردازش") ||
                                statusLabel.includes("تکمیل") ||
                                statusLabel.includes("ارسال")
                                  ? "blue"
                                  : statusLabel.includes("انتظار")
                                    ? "amber"
                                    : "")
                              }
                            >
                              {statusLabel}
                            </span>
                            <select
                              aria-label={`تغییر سریع وضعیت سفارش ${formatPublicOrderNumber(ord.orderNumber, ord.id)}`}
                              value={statusValue}
                              onChange={(e) =>
                                void handleQuickStatusChange(ord.id, e.target.value)
                              }
                              style={{
                                height: "26px",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                background: "#fff",
                                fontSize: "10px",
                                padding: "0 4px",
                              }}
                            >
                              {!statusValue ? <option value="" disabled>وضعیت ثبت نشده · انتخاب کنید</option> : null}
                              {ALL_ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td>
                          <strong>{formatPriceToman(ord.totalToman)}</strong>
                        </td>
                        <td>{toPersianDigits(ord.createdAt.slice(0, 10))}</td>
                        <td>
                          <div style={{ display: "flex", gap: "5px" }}>
                            <button
                              type="button"
                              className="admin-button"
                              style={{ minHeight: "28px", padding: "4px 9px" }}
                              onClick={() => openOrderModal(ord)}
                            >
                              جزئیات و تغییر وضعیت
                            </button>
                            <Link
                              href={`/invoice/${encodeURIComponent(ord.id)}`}
                              target="_blank"
                              className="admin-button secondary"
                              style={{ minHeight: "28px", padding: "4px 9px" }}
                            >
                              فاکتور ↗
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "14px",
              paddingTop: "12px",
              borderTop: "1px solid #edf0f5",
            }}
          >
            <button
              type="button"
              className="admin-button secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              صفحه قبلی
            </button>
            <span style={{ fontSize: "11px", color: "#475467" }}>
              صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
            </span>
            <button
              type="button"
              className="admin-button secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              صفحه بعدی
            </button>
          </div>
        </div>
      </section>

      {selectedOrder ? (
        <div
          className="admin-studio-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`جزئیات سفارش ${formatPublicOrderNumber(selectedOrder.orderNumber, selectedOrder.id)}`}
        >
          <div className="admin-studio-modal">
            <header className="admin-card-head">
              <div>
                <h2>پرونده کامل سفارش {formatPublicOrderNumber(selectedOrder.orderNumber, selectedOrder.id)}</h2>
                <p>
                  ثبت‌شده در تاریخ {toPersianDigits(selectedOrder.createdAt)} · مبلغ کل:{" "}
                  {formatPriceToman(selectedOrder.totalToman)}
                </p>
              </div>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setSelectedOrder(null)}
              >
                بستن ✕
              </button>
            </header>

            <form className="admin-local-form-body" onSubmit={handleSaveOrder}>
              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  marginBottom: "14px",
                  fontSize: "11px",
                  lineHeight: 1.9,
                }}
              >
                <div>
                  <strong>گیرنده:</strong>{" "}
                  {selectedOrder.delivery?.recipientName || selectedOrder.customer} ·{" "}
                  <strong>شماره تماس:</strong>{" "}
                  {toPersianDigits(
                    selectedOrder.delivery?.phone || selectedOrder.phone || "-",
                  )}
                </div>
                <div>
                  <strong>نشانی کامل ارسال:</strong>{" "}
                  {selectedOrder.delivery?.province || ""}{" "}
                  {selectedOrder.delivery?.city || ""} -{" "}
                  {selectedOrder.delivery?.address || "-"} (کد پستی:{" "}
                  {toPersianDigits(selectedOrder.delivery?.postalCode || "-")})
                </div>
              </div>

              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                <div className="admin-table-wrap" style={{ marginBottom: "14px" }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>نام قطعه خریداری‌شده</th>
                        <th>کد فنی</th>
                        <th>تعداد</th>
                        <th>قیمت واحد</th>
                        <th>جمع ردیف</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((line, idx) => (
                        <tr key={`${line.productId || idx}`}>
                          <td style={{ whiteSpace: "normal" }}>{line.name}</td>
                          <td>{line.sku || "-"}</td>
                          <td>{toPersianDigits(line.quantity || 1)} عدد</td>
                          <td>{formatPriceToman(line.unitPriceToman || 0)}</td>
                          <td>{formatPriceToman(line.lineTotalToman || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <div className="admin-local-fields">
                <label className="admin-local-field">
                  <span className="admin-local-label">وضعیت سفارش</span>
                  <select
                    value={editStatus}
                    required
                    onChange={(e) => setEditStatus(e.target.value)}
                  >
                    {!editStatus ? <option value="" disabled>وضعیت ثبت نشده · انتخاب کنید</option> : null}
                    {ALL_ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="admin-local-field">
                  <span className="admin-local-label">
                    کد رهگیری پستی / تیپاکس / باربری
                  </span>
                  <input
                    style={{ direction: "ltr" }}
                    value={editTracking}
                    placeholder="مثلاً 24891003948102"
                    onChange={(e) => setEditTracking(e.target.value)}
                  />
                </label>
              </div>

              <label className="admin-local-field" style={{ marginTop: "12px" }}>
                <span className="admin-local-label">یادداشت اپراتور انبار و ارسال</span>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                />
              </label>

              <div className="admin-local-form-footer">
                <button type="submit" className="admin-button">
                  ذخیره وضعیت و کد رهگیری سفارش
                </button>
                <Link
                  href={`/invoice/${encodeURIComponent(selectedOrder.id)}`}
                  target="_blank"
                  className="admin-button secondary"
                >
                  مشاهده و چاپ فاکتور رسمی ↗
                </Link>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type OrderStageTemplateRecord = {
  id: string;
  stage: string;
  emailSubject: string;
  emailBody: string;
  smsPattern: string;
  autoSendEmail?: boolean;
  autoSendSms?: boolean;
};

const DEFAULT_STAGE_TEMPLATES: OrderStageTemplateRecord[] = [
  {
    id: "STAGE-PENDING",
    stage: "در انتظار پرداخت",
    emailSubject: "سفارش #{order_id} در شیفتر یدک ثبت شد (در انتظار پرداخت)",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شما با شماره <strong>#{order_id}</strong> به مبلغ <strong>{total_toman} تومان</strong> در فروشگاه شیفتر یدک ثبت گردید و در مرحله <strong>{status}</strong> قرار دارد.</p><p>پس از تکمیل پرداخت آنلاین، آماده‌سازی و ارسال قطعات بلافاصله آغاز خواهد شد.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "مشتری گرامی {customer_name}، سفارش #{order_id} در شیفتر یدک ثبت شد و در انتظار پرداخت است.",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-PROCESSING",
    stage: "در حال پردازش",
    emailSubject: "تایید پرداخت و شروع پردازش سفارش #{order_id} در شیفتر یدک",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>پرداخت سفارش شماره <strong>#{order_id}</strong> به مبلغ <strong>{total_toman} تومان</strong> با موفقیت تایید شد و سفارش شما وارد مرحله <strong>{status}</strong> گردید.</p><p>کارشناسان انبار فنی شیفتر یدک در حال کنترل اصالت و آماده‌سازی قطعات شما هستند.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "{customer_name} عزیز، سفارش #{order_id} وارد مرحله در حال پردازش در انبار شیفتر یدک شد.",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-PROCESSED",
    stage: "پردازش شده",
    emailSubject: "سفارش #{order_id} در شیفتر یدک پردازش و آماده ارسال شد",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شما با شماره <strong>#{order_id}</strong> با موفقیت در انبار شیفتر یدک کنترل کیفی و <strong>پردازش شده</strong> است.</p><p>بسته شما آماده تحویل به واحد ارسال می‌باشد و کد رهگیری مرسوله به زودی برای شما ارسال خواهد شد.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "{customer_name} عزیز، سفارش #{order_id} در شیفتر یدک پردازش شده و آماده تحویل به واحد ارسال است.",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-PACKING",
    stage: "در حال بسته بندی",
    emailSubject: "سفارش #{order_id} در حال بسته‌بندی ایمن در شیفتر یدک",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>اقلام سفارش شماره <strong>#{order_id}</strong> هم‌اکنون در واحد بسته‌بندی شیفتر یدک در حال بسته‌بندی ضدضربه هستند.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "سفارش #{order_id} در شیفتر یدک در حال بسته‌بندی است.",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-SENDPOST",
    stage: "تحویل به پست",
    emailSubject: "تحویل سفارش #{order_id} به پست | کد رهگیری: {tracking_code}",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شماره <strong>#{order_id}</strong> تحویل واحد پستی گردید.</p><p><strong>کد رهگیری مرسوله:</strong> {tracking_code}</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "سفارش #{order_id} تحویل پست شد. کد رهگیری: {tracking_code}",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-SHIPPED",
    stage: "ارسال شده",
    emailSubject: "سفارش #{order_id} از شیفتر یدک ارسال شد | کد رهگیری: {tracking_code}",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شما با شماره <strong>#{order_id}</strong> از انبار شیفتر یدک <strong>ارسال شده</strong> است.</p><p><strong>کد رهگیری پستی / باربری:</strong> <code style="background:#eff6ff;padding:3px 8px;border-radius:6px;color:#1d4ed8">{tracking_code}</code></p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "مشتری گرامی {customer_name}، سفارش #{order_id} ارسال شد. کد رهگیری: {tracking_code}",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-COMPLETED",
    stage: "تحویل شده",
    emailSubject: "تکمیل و تحویل سفارش #{order_id} | سپاس از خرید شما از شیفتر یدک",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شماره <strong>#{order_id}</strong> در وضعیت <strong>تحویل شده</strong> ثبت گردید. از اعتماد شما به فروشگاه تخصصی قطعات موتورسیکلت شیفتر یدک سپاسگزاریم.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "{customer_name} عزیز، از خرید شما از شیفتر یدک سپاسگزاریم. سفارش #{order_id} تحویل شد.",
    autoSendEmail: true,
    autoSendSms: true,
  },
  {
    id: "STAGE-CANCELLED",
    stage: "لغو شده",
    emailSubject: "لغو سفارش #{order_id} در شیفتر یدک",
    emailBody:
      '<div dir="rtl" style="font-family:Tahoma,sans-serif;line-height:1.9;color:#0f172a"><h3>مشتری گرامی {customer_name}،</h3><p>سفارش شماره <strong>#{order_id}</strong> به وضعیت <strong>لغو شده</strong> تغییر یافت. در صورت نیاز به راهنمایی، پشتیبانی شیفتر یدک در کنار شماست.</p><hr><small>پشتیبانی شیفتر یدک: ۰۹۱۲۹۲۴۰۷۳۵ | info@shifteryadak.ir</small></div>',
    smsPattern: "مشتری گرامی، سفارش #{order_id} در شیفتر یدک لغو گردید.",
    autoSendEmail: true,
    autoSendSms: false,
  },
];

export function OrderStageTemplatesPanel({
  onNotice,
}: {
  onNotice?: (msg: string) => void;
}) {
  const [templates, setTemplates] = useState<OrderStageTemplateRecord[]>(DEFAULT_STAGE_TEMPLATES);
  const [activeStage, setActiveStage] = useState<string>("پردازش شده");
  const [saving, setSaving] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/v1/admin/records/order-stage-templates`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as { items?: OrderStageTemplateRecord[] };
        if (Array.isArray(json.items) && json.items.length > 0) {
          setTemplates(json.items);
        }
      } catch {
        // Keep seeded templates
      }
    })();
  }, []);

  const currentTpl =
    templates.find((t) => t.stage === activeStage) ||
    templates[0] ||
    DEFAULT_STAGE_TEMPLATES[0];

  const updateCurrentField = (patch: Partial<OrderStageTemplateRecord>) => {
    setTemplates((prev) =>
      prev.map((item) =>
        item.stage === currentTpl.stage ? { ...item, ...patch } : item,
      ),
    );
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setLocalMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/records/order-stage-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentTpl),
      });
      const json = await res.json();
      if (json.ok) {
        if (Array.isArray(json.items) && json.items.length > 0) {
          setTemplates(json.items);
        }
        const m = `قالب ایمیل و پیامک مرحله «${currentTpl.stage}» با موفقیت ذخیره شد.`;
        setLocalMsg(m);
        onNotice?.(m);
      }
    } catch {
      setLocalMsg("خطا در ذخیره قالب مرحله سفارش.");
    } finally {
      setSaving(false);
    }
  };

  const handleSendStageTestEmail = async () => {
    const cleanEmail = testEmail.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setLocalMsg("لطفاً آدرس ایمیل گیرنده را به درستی وارد کنید.");
      return;
    }
    setSendingTest(true);
    setLocalMsg(null);
    try {
      const renderedSubject = currentTpl.emailSubject
        .replaceAll("{customer_name}", "اهورا")
        .replaceAll("{order_id}", "SHF-57032")
        .replaceAll("{status}", currentTpl.stage)
        .replaceAll("{tracking_code}", "24891003948102")
        .replaceAll("{total_toman}", "۳٬۲۴۰٬۰۰۰");
      const renderedBody = currentTpl.emailBody
        .replaceAll("{customer_name}", "اهورا")
        .replaceAll("{order_id}", "SHF-57032")
        .replaceAll("{status}", currentTpl.stage)
        .replaceAll("{tracking_code}", "24891003948102")
        .replaceAll("{total_toman}", "۳٬۲۴۰٬۰۰۰");

      const res = await fetch(`${API_BASE}/api/v1/admin/emails/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "stage_test",
          recipientEmail: cleanEmail,
          recipientName: "اهورا",
          subject: renderedSubject,
          body: renderedBody,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        const m = json.message || `ایمیل مرحله «${currentTpl.stage}» به ${cleanEmail} ارسال شد.`;
        setLocalMsg(m);
        onNotice?.(m);
      } else {
        setLocalMsg(json.message || "خطا در ارسال ایمیل مرحله.");
      }
    } catch {
      setLocalMsg("خطا در برقراری ارتباط با سرور ایمیل.");
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <section className="admin-card">
      <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2>تنظیمات پویا متن ارسالی به مشتری در هر مرحله سفارش (ایمیل و پیامک خودکار)</h2>
          <p>
            متن و موضوع ایمیل و پیامکی که به محض تغییر وضعیت سفارش در هر مرحله برای مشتری ارسال می‌شود را به‌صورت پویا ویرایش و آزمایش کنید
          </p>
        </div>
      </header>
      <div className="admin-card-body">
        <div className="admin-pill-tabs" style={{ marginBottom: "14px" }}>
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={`admin-pill-tab ${tpl.stage === currentTpl.stage ? "is-active" : ""}`}
              onClick={() => {
                setActiveStage(tpl.stage);
                setLocalMsg(null);
              }}
            >
              مرحله: {tpl.stage}
            </button>
          ))}
        </div>

        {localMsg ? (
          <div
            className="admin-demo-notice"
            style={{
              background: "#eff6ff",
              borderColor: "#93c5fd",
              color: "#1e3a8a",
              marginBottom: "12px",
            }}
          >
            <span>{localMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSaveTemplate} style={{ display: "grid", gap: "12px" }}>
          <div className="admin-local-fields">
            <label className="admin-local-field">
              <span className="admin-local-label">
                موضوع ایمیل ارسالی در مرحله «{currentTpl.stage}»
              </span>
              <input
                value={currentTpl.emailSubject}
                onChange={(e) => updateCurrentField({ emailSubject: e.target.value })}
              />
            </label>
            <label className="admin-local-field">
              <span className="admin-local-label">
                متن پیامک (SMS) مرحله «{currentTpl.stage}»
              </span>
              <input
                value={currentTpl.smsPattern}
                onChange={(e) => updateCurrentField({ smsPattern: e.target.value })}
              />
            </label>
          </div>

          <label className="admin-local-field">
            <span className="admin-local-label">
              متن کامل ایمیل (HTML) مرحله «{currentTpl.stage}» (متغیرهای پویا:{" "}
              <code>{"{customer_name}"}</code> ، <code>{"{order_id}"}</code> ،{" "}
              <code>{"{status}"}</code> ، <code>{"{tracking_code}"}</code> ،{" "}
              <code>{"{total_toman}"}</code>)
            </span>
            <textarea
              rows={4}
              value={currentTpl.emailBody}
              onChange={(e) => updateCurrentField({ emailBody: e.target.value })}
            />
          </label>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              padding: "10px 12px",
              borderRadius: "10px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
            }}
          >
            <button type="submit" className="admin-button" disabled={saving}>
              {saving ? "در حال ذخیره..." : `ذخیره قالب مرحله «${currentTpl.stage}»`}
            </button>

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <input
                type="email"
                style={{
                  minHeight: "38px",
                  padding: "6px 10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  direction: "ltr",
                  fontSize: "11px",
                  minWidth: "200px",
                }}
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="customer@example.com"
              />
              <button
                type="button"
                className="admin-button secondary"
                disabled={sendingTest}
                onClick={() => void handleSendStageTestEmail()}
              >
                {sendingTest
                  ? "در حال ارسال ایمیل..."
                  : `ارسال مستقیم ایمیل این مرحله به ${testEmail || "گیرنده"}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
