// Author: @mabae / ahura
"use client";

import { useCallback, useEffect, useState } from "react";
import { FileUp, Play, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";

const API_BASE =
  process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

export interface ImportedExcelListGroup {
  id: string;
  groupKey: string;
  name: string;
  filename: string;
  sourceNamespace: string;
  markupPercent: number;
  priceUnit: string;
  productCount: number;
  inStockCount: number;
  outOfStockCount: number;
  status: string;
  memberIds: string[];
  memberNames: string[];
  createdAt: string;
  updatedAt: string;
}

interface ExcelPreviewRow {
  sheet: string;
  rowNumber: number;
  code: string;
  name: string;
  model: string;
  title: string;
  rawPrice: number;
  baseToman: number;
  finalPrice: number;
  outOfStock: boolean;
  importKey: string;
}

interface ExcelSheetDetection {
  sheet: string;
  headerRow: number;
  codeCol: string;
  nameCol: string;
  modelCol: string;
  priceCol: string;
  unit: string;
}

interface ComparisonSummary {
  priceChangesCount: number;
  stockChangesCount: number;
  newItemsCount: number;
  ambiguousKeysCount: number;
  rawResult?: Record<string, unknown>;
}

export default function ImportPreview() {
  // 1:1 Excel (.xlsx / .csv) Importer & Per-Excel-Name درصد سود Chooser State
  const [excelLists, setExcelLists] = useState<ImportedExcelListGroup[]>([]);
  const [listMarkups, setListMarkups] = useState<Record<string, string>>({});
  const [busyListId, setBusyListId] = useState<string | null>(null);

  const [excelFileName, setExcelFileName] = useState("لیست قیمت قطعات اصلی شرکت هانی موتور.xlsx");
  const [excelBase64, setExcelBase64] = useState("");
  const [excelCsvText, setExcelCsvText] = useState(
    "کد فنی,نام قطعه,مدل موتور,قیمت (ریال)\n22110-K97-T00,پولکی کلاچ جلو اصلی,PCX150,14500000\n06455-K59-A71,لنت ترمز جلو دیسکی اصلی,CLICK 150,9800000\n31917-KPH-901,شمع موتور سوزنی ایریدیوم,W125,6200000",
  );
  const [excelMarkup, setExcelMarkup] = useState("15");
  const [excelUnit, setExcelUnit] = useState("auto");
  const [excelPreviewSheets, setExcelPreviewSheets] = useState<ExcelSheetDetection[]>([]);
  const [excelPreviewSample, setExcelPreviewSample] = useState<ExcelPreviewRow[]>([]);
  const [excelStats, setExcelStats] = useState<{
    readyCount: number;
    outOfStockCount: number;
    skippedCount: number;
    totalParsed: number;
  } | null>(null);
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelMessage, setExcelMessage] = useState<string | null>(null);

  // Cookma / Partner CSV Compare State
  const [fileName, setFileName] = useState("");
  const [rawCsv, setRawCsv] = useState("");
  const [rows, setRows] = useState<string[][]>([]);
  const [source, setSource] = useState<"cookma" | "other">("cookma");
  const [defaultPercent, setDefaultPercent] = useState<number>(40);
  const [oldPercent, setOldPercent] = useState<number>(20);
  const [newPercent, setNewPercent] = useState<number>(40);
  const [message, setMessage] = useState("آماده بارگذاری فایل CSV یا اکسل");
  const [syncing, setSyncing] = useState(false);
  const [comparison, setComparison] = useState<ComparisonSummary | null>(null);
  const [diagnostics, setDiagnostics] = useState<Record<string, unknown> | null>(null);
  const [recoveryInfo, setRecoveryInfo] = useState<Record<string, unknown> | null>(null);

  const loadImportedExcelLists = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/excel/lists`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        const items: ImportedExcelListGroup[] = Array.isArray(json.items) ? json.items : [];
        setExcelLists(items);
        setListMarkups((prev) => {
          const next = { ...prev };
          for (const item of items) {
            if (next[item.id] === undefined) {
              next[item.id] = String(item.markupPercent);
            }
          }
          return next;
        });
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    void loadImportedExcelLists();
  }, [loadImportedExcelLists]);

  async function onExcelFileSelected(file?: File) {
    if (!file) return;
    setExcelFileName(file.name);
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
      const text = await file.text();
      setExcelCsvText(text);
      setExcelBase64("");
      setExcelMessage(`فایل متنی/CSV «${file.name}» خوانده شد. دکمه پیش‌نمایش یا درون‌ریزی را بزنید.`);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        setExcelBase64(result);
        setExcelMessage(`فایل باینری اکسل «${file.name}» بارگذاری شد. آماده پیش‌نمایش و درون‌ریزی.`);
      };
      reader.readAsDataURL(file);
    }
  }

  async function runExcelPreview() {
    setExcelBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/excel/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: excelFileName,
          fileBase64: excelBase64 || undefined,
          csvText: excelBase64 ? undefined : excelCsvText,
          markupPercent: Number(excelMarkup) || 0,
          priceUnit: excelUnit,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setExcelPreviewSheets(Array.isArray(json.sheets) ? json.sheets : []);
        setExcelPreviewSample(Array.isArray(json.sample) ? json.sample : []);
        setExcelStats({
          readyCount: json.readyCount || 0,
          outOfStockCount: json.outOfStockCount || 0,
          skippedCount: json.skippedCount || 0,
          totalParsed: json.totalParsed || 0,
        });
        setExcelMessage(json.message);
      } else {
        setExcelMessage(json.message || "خطا در پیش‌نمایش فایل اکسل.");
      }
    } catch {
      setExcelMessage("خطا در ارتباط با سرور هنگام پیش‌نمایش فایل اکسل.");
    } finally {
      setExcelBusy(false);
    }
  }

  async function runExcelImport() {
    setExcelBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/excel/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: excelFileName,
          fileBase64: excelBase64 || undefined,
          csvText: excelBase64 ? undefined : excelCsvText,
          markupPercent: Number(excelMarkup) || 0,
          priceUnit: excelUnit,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setExcelMessage(json.message);
        if (Array.isArray(json.importedLists)) {
          setExcelLists(json.importedLists);
          const nextMarkups: Record<string, string> = {};
          for (const g of json.importedLists as ImportedExcelListGroup[]) {
            nextMarkups[g.id] = String(g.markupPercent);
          }
          setListMarkups(nextMarkups);
        } else {
          await loadImportedExcelLists();
        }
      } else {
        setExcelMessage(json.message || "خطا در درون‌ریزی فایل اکسل.");
      }
    } catch {
      setExcelMessage("خطا در ارتباط با سرور هنگام درون‌ریزی فایل اکسل.");
    } finally {
      setExcelBusy(false);
    }
  }

  async function applyMarkupForExcelList(list: ImportedExcelListGroup) {
    setBusyListId(list.id);
    const pct = Number(listMarkups[list.id] ?? list.markupPercent) || 0;
    try {
      const res = await fetch(`${API_BASE}/api/v1/ahura-v16/excel/lists/markup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listId: list.id,
          markupPercent: pct,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setExcelMessage(json.message);
        if (Array.isArray(json.items)) {
          setExcelLists(json.items);
        } else {
          await loadImportedExcelLists();
        }
      } else {
        setExcelMessage(json.message || "خطا در اعمال درصد سود لیست اکسل.");
      }
    } catch {
      setExcelMessage("خطا در ارتباط با سرور هنگام اعمال درصد سود لیست اکسل.");
    } finally {
      setBusyListId(null);
    }
  }

  async function deleteExcelList(list: ImportedExcelListGroup) {
    setBusyListId(list.id);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/ahura-v16/excel/lists/${encodeURIComponent(list.id)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json.ok) {
        setExcelMessage(json.message);
        await loadImportedExcelLists();
      }
    } catch {
      setExcelMessage("خطا در حذف لیست اکسل.");
    } finally {
      setBusyListId(null);
    }
  }

  async function onFile(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setRows([]);
      setFileName(file.name);
      setMessage("اندازه فایل باید کمتر از ۵ مگابایت باشد");
      return;
    }
    setFileName(file.name);
    const text = await file.text();
    setRawCsv(text);
    const lines = text.split(/\r?\n/).filter(Boolean).slice(0, 21);
    const parsed = lines.map((line) => line.split(",").map((cell) => cell.trim()));
    setRows(parsed);
    setMessage("فایل با موفقیت خوانده شد و آماده مقایسه هوشمند با موتور راست است");
  }

  async function runLiveCompareSync() {
    setSyncing(true);
    setMessage("در حال ارسال فایل به موتور همگام‌سازی CSV و محاسبه تغییرات قیمت و موجودی");
    try {
      const sampleRef =
        "نام,دسته,قیمت,ویژگی,لینک,هش\nلنت ترمز هوندا کلیک (CL-110),لنت ترمز,180000,برند: کوکما | واحد: دست,https://cookma.ir/1,28e03ec4f6b74bca34e7000000000000";
      const uploaded =
        rawCsv.trim().length > 0
          ? rawCsv
          : "نام,دسته,قیمت,ویژگی,لینک,هش\nلنت ترمز هوندا کلیک (CL-110),لنت ترمز,220000,برند: کوکما | واحد: دست,https://cookma.ir/1,28e03ec4f6b74bca34e7000000000000\nدیسک ترمز جلو PCX150 (DSK-902),ترمز,950000,برند: هوندا | واحد: عدد,https://cookma.ir/2,99aabbccddeeff001122334455667788";

      const res = await fetch(`${API_BASE}/api/v1/csv-compare/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          referenceCsv: sampleRef,
          uploadedCsv: uploaded,
          defaultPercent,
        }),
      });
      const data = await res.json();
      const comp = data?.comparison || {};
      const priceChangesCount = Object.keys(comp.price_changes || {}).length;
      const stockChangesCount = Object.keys(comp.stock_changes || {}).length;
      const newItemsCount = Object.keys(comp.new_items || {}).length;
      const ambiguousKeysCount = Array.isArray(data?.ambiguousKeys) ? data.ambiguousKeys.length : 0;

      setComparison({
        priceChangesCount,
        stockChangesCount,
        newItemsCount,
        ambiguousKeysCount,
        rawResult: data,
      });
      setMessage(
        `همگام‌سازی و مقایسه کامل شد (${priceChangesCount} تغییر قیمت و ${stockChangesCount} تغییر موجودی و ${newItemsCount} کالای جدید)`,
      );
    } catch {
      setMessage("خطا در ارتباط با سرویس همگام‌سازی CSV در سرور محلی راست");
    } finally {
      setSyncing(false);
    }
  }

  async function runCatalogDiagnostics() {
    try {
      const res = await fetch(`${API_BASE}/api/v1/csv-compare/diagnostics`);
      const data = await res.json();
      setDiagnostics(data);
      setMessage("گزارش سلامت قیمت‌های سایه و یکپارچگی جدول جستجوی کاتالوگ دریافت شد");
    } catch {
      setMessage("خطا در دریافت گزارش سلامت کاتالوگ از سرور راست");
    }
  }

  async function runPriceRecovery() {
    try {
      const res = await fetch(`${API_BASE}/api/v1/csv-compare/recover-prices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dryRun: false,
          bulkReplaceOldPercent: oldPercent,
          bulkReplaceNewPercent: newPercent,
        }),
      });
      const data = await res.json();
      setRecoveryInfo(data);
      setMessage("بازگردانی قیمت‌های صفرشده از تاریخچه پشتیبان و جایگزینی درصد سود انجام شد");
    } catch {
      setMessage("خطا در اجرای بازگردانی قیمت‌ها");
    }
  }

  return (
    <div className="admin-stack">
      {/* SECTION 1: 1:1 IMPORTED EXCEL LISTS & PER-EXCEL-NAME درصد سود CHOOSER */}
      <section className="admin-card" id="ahura-imported-lists">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>لیست‌های واردشده از اکسل (تنظیم جداگانه درصد سود برای هر نام فایل اکسل)</h2>
            <p>
              پورت ۱ به ۱ بخش «لیست های وارد شده از اکسل» اهورا | هر فایل اکسل نام و درصد سود اختصاصی خودش را دارد و تغییر درصد سود، قیمت تمامی قطعات همان لیست را بلافاصله با فرمول گرد کردن به ۱٬۰۰۰ تومان بازمحاسبه می‌کند
            </p>
          </div>
          <span className="admin-status blue">
            {toPersianDigits(excelLists.length)} لیست اکسل فعال
          </span>
        </header>

        <div className="admin-card-body">
          {excelMessage ? (
            <div
              className="admin-demo-notice"
              style={{
                justifyContent: "space-between",
                alignItems: "center",
                background: "#ecfdf5",
                borderColor: "#6ee7b7",
                color: "#065f46",
                marginBottom: "14px",
              }}
            >
              <span>{excelMessage}</span>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setExcelMessage(null)}
              >
                بستن
              </button>
            </div>
          ) : null}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>نام لیست اکسل / فایل تامین‌کننده</th>
                  <th>تعداد کل قطعات</th>
                  <th>موجود / ناموجود</th>
                  <th>واحد پول مبنا</th>
                  <th>بروزرسانی</th>
                  <th>تنظیم درصد سود اختصاصی این لیست (۰ تا ۵۰۰٪)</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {excelLists.map((list) => {
                  const val = listMarkups[list.id] ?? String(list.markupPercent);
                  const isBusy = busyListId === list.id;
                  return (
                    <tr key={list.id}>
                      <td style={{ whiteSpace: "normal", maxWidth: "280px" }}>
                        <strong style={{ fontSize: "11px", display: "block", color: "#0f172a" }}>
                          {list.name}
                        </strong>
                        <span style={{ fontSize: "9px", color: "#64748b" }}>
                          فایل: {list.filename}
                          {list.memberNames.length > 1
                            ? ` (ادغام خودکار ${toPersianDigits(list.memberNames.length)} فایل هم‌نام)`
                            : ""}
                        </span>
                      </td>
                      <td>
                        <strong>{toPersianDigits(list.productCount)} قطعه</strong>
                      </td>
                      <td>
                        <span className="admin-status blue">
                          {toPersianDigits(list.inStockCount)} موجود
                        </span>{" "}
                        <span className="admin-status amber">
                          {toPersianDigits(list.outOfStockCount)} ناموجود
                        </span>
                      </td>
                      <td>
                        {list.priceUnit === "rial"
                          ? "ریال (تبدیل خودکار ÷ ۱۰)"
                          : list.priceUnit === "toman"
                            ? "تومان"
                            : "تشخیص خودکار (ریال/تومان)"}
                      </td>
                      <td>{toPersianDigits(list.updatedAt)}</td>
                      <td>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            step="0.5"
                            className="admin-inline-input"
                            style={{ width: "86px", direction: "ltr", textAlign: "center" }}
                            value={val}
                            onChange={(e) =>
                              setListMarkups((prev) => ({
                                ...prev,
                                [list.id]: e.target.value,
                              }))
                            }
                            aria-label={`درصد سود ${list.name}`}
                          />
                          <strong>٪ سود</strong>
                          <button
                            type="button"
                            className="admin-button"
                            style={{ minHeight: "30px", padding: "4px 11px" }}
                            disabled={isBusy}
                            onClick={() => void applyMarkupForExcelList(list)}
                          >
                            {isBusy ? "در حال محاسبه..." : "اعمال درصد سود"}
                          </button>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-button secondary"
                          style={{
                            minHeight: "30px",
                            padding: "4px 9px",
                            color: "#b91c1c",
                            borderColor: "#fecaca",
                          }}
                          disabled={isBusy}
                          onClick={() => void deleteExcelList(list)}
                          title="حذف این لیست اکسل و محصولات آن"
                        >
                          <Trash2 aria-hidden="true" width={14} height={14} /> حذف لیست
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: 1:1 EXCEL (.XLSX / .CSV) WORKBOOK IMPORTER */}
      <section className="admin-card" id="ahura-excel">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>درون‌ریزی مستقیم فایل اکسل (.xlsx / .csv) با انتخاب درصد سود اختصاصی</h2>
            <p>
              تشخیص خودکار شیت‌ها، ردیف هدر و ستون‌های «کد فنی»، «نام قطعه»، «مدل موتور» و «قیمت (ریال یا تومان)» | کالاهای بدون قیمت یا دارای «-» به‌طور خودکار به عنوان ناموجود ثبت می‌شوند
            </p>
          </div>
          <span className="admin-status blue">موتور بومی парسر .xlsx و .csv در Rust</span>
        </header>

        <div className="admin-card-body">
          <div className="admin-local-fields" style={{ marginBottom: "14px" }}>
            <label className="admin-local-field">
              <span className="admin-local-label">
                نام فایل / لیست اکسل (در جدول بالا با همین نام ذخیره می‌شود)
              </span>
              <input
                value={excelFileName}
                onChange={(e) => setExcelFileName(e.target.value)}
                placeholder="مثلاً لیست قیمت قطعات شرکت هانی موتور آبان.xlsx"
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">سود این فایل اکسل (درصد | ۰ تا ۵۰۰٪)</span>
              <input
                type="number"
                min={0}
                max={500}
                step="0.5"
                style={{ direction: "ltr" }}
                value={excelMarkup}
                onChange={(e) => setExcelMarkup(e.target.value)}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">واحد پول ستون قیمت در فایل اکسل</span>
              <select
                value={excelUnit}
                onChange={(e) => setExcelUnit(e.target.value)}
              >
                <option value="auto">تشخیص خودکار (ریال یا تومان بر اساس ارقام)</option>
                <option value="rial">ریال (تبدیل خودکار به تومان ÷ ۱۰)</option>
                <option value="toman">تومان</option>
              </select>
            </label>

            <div className="admin-local-field">
              <span className="admin-local-label">انتخاب فایل اکسل (.xlsx) یا CSV از سیستم</span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <label className="admin-button secondary" style={{ cursor: "pointer" }}>
                  <FileUp aria-hidden="true" /> انتخاب فایل .xlsx یا .csv
                  <input
                    hidden
                    type="file"
                    accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(e) => void onExcelFileSelected(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  className="admin-button secondary"
                  disabled={excelBusy}
                  onClick={() => void runExcelPreview()}
                >
                  پیش‌نمایش ستون‌ها و قیمت نهایی
                </button>
                <button
                  type="button"
                  className="admin-button"
                  disabled={excelBusy}
                  onClick={() => void runExcelImport()}
                >
                  <Play aria-hidden="true" />{" "}
                  {excelBusy ? "در حال پردازش..." : "درون‌ریزی در کاتالوگ و ثبت در لیست‌های اکسل"}
                </button>
              </div>
            </div>
          </div>

          {!excelBase64 ? (
            <label className="admin-local-field" style={{ marginBottom: "14px" }}>
              <span className="admin-local-label">
                یا الصاق مستقیم ردیف‌های اکسل / CSV (کد فنی، نام قطعه، مدل موتور، قیمت):
              </span>
              <textarea
                style={{ direction: "ltr", fontFamily: "monospace", minHeight: "95px" }}
                value={excelCsvText}
                onChange={(e) => setExcelCsvText(e.target.value)}
              />
            </label>
          ) : (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "10px",
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                fontSize: "11px",
                marginBottom: "14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>
                فایل باینری اکسل <strong>{excelFileName}</strong> آماده پردازش است.
              </span>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setExcelBase64("")}
              >
                پاک کردن فایل انتخابی
              </button>
            </div>
          )}

          {excelStats ? (
            <div className="admin-kpis" style={{ marginTop: "12px" }}>
              <div className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>کل ردیف‌های استخراج‌شده</span>
                </div>
                <div className="admin-kpi-value">
                  {toPersianDigits(excelStats.totalParsed)}
                </div>
              </div>
              <div className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>آماده فروش (دارای قیمت)</span>
                </div>
                <div className="admin-kpi-value" style={{ color: "#059669" }}>
                  {toPersianDigits(excelStats.readyCount)}
                </div>
              </div>
              <div className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>ناموجود (بدون قیمت / خط تیره)</span>
                </div>
                <div className="admin-kpi-value" style={{ color: "#d97706" }}>
                  {toPersianDigits(excelStats.outOfStockCount)}
                </div>
              </div>
              <div className="admin-kpi">
                <div className="admin-kpi-top">
                  <span>شیت‌های شناسایی‌شده</span>
                </div>
                <div className="admin-kpi-value">
                  {toPersianDigits(excelPreviewSheets.length)}
                </div>
              </div>
            </div>
          ) : null}

          {excelPreviewSample.length > 0 ? (
            <div className="admin-table-wrap" style={{ marginTop: "12px" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ردیف</th>
                    <th>کد فنی</th>
                    <th>عنوان نهایی محصول در سایت</th>
                    <th>مدل موتور</th>
                    <th>قیمت پایه (تومان)</th>
                    <th>قیمت نهایی با سود ٪{toPersianDigits(excelMarkup)}</th>
                    <th>وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {excelPreviewSample.map((r) => (
                    <tr key={r.importKey}>
                      <td>{toPersianDigits(r.rowNumber)}</td>
                      <td>{r.code || r.importKey}</td>
                      <td style={{ whiteSpace: "normal" }}>
                        <strong>{r.title}</strong>
                      </td>
                      <td>{r.model || "-"}</td>
                      <td>{formatPriceToman(r.baseToman)}</td>
                      <td>
                        <strong style={{ color: "#059669" }}>
                          {r.outOfStock ? "ناموجود" : formatPriceToman(r.finalPrice)}
                        </strong>
                      </td>
                      <td>
                        <span className={"admin-status " + (r.outOfStock ? "amber" : "blue")}>
                          {r.outOfStock ? "ناموجود" : "موجود"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 3: COOKMA & OTHER SITES CSV COMPARE & SHADOW PRICE RECOVERY */}
      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>بارگذاری و همگام‌سازی هوشمند CSV (کوکما و سایت‌های همکار)</h2>
            <p>مقایسه خط به خط هش محصول و کد فنی با استخراج خودکار ویژگی‌ها و محافظت از قیمت سایه</p>
          </div>
          <span className="admin-status">متصل به موتور Rust CSV Sync</span>
        </header>
        <div className="admin-card-body">
          <div className="admin-local-fields" style={{ marginBottom: 14 }}>
            <label className="admin-local-field">
              <span className="admin-local-label">منبع لیست قیمت</span>
              <select
                className="admin-settings-search"
                value={source}
                onChange={(e) => {
                  const val = e.target.value as "cookma" | "other";
                  setSource(val);
                  setDefaultPercent(val === "cookma" ? 40 : 20);
                }}
              >
                <option value="cookma">کوکما (Cookma CSV Sync)</option>
                <option value="other">سایت‌های دیگر (مسترکلاه و استارسیکلت و گازرو و کلاه کاسکت)</option>
              </select>
            </label>
            <label className="admin-local-field">
              <span className="admin-local-label">درصد سود پیش‌فرض</span>
              <input
                type="number"
                className="admin-settings-search"
                value={defaultPercent}
                onChange={(e) => setDefaultPercent(Number(e.target.value) || 0)}
              />
            </label>
            <label className="admin-local-field">
              <span className="admin-local-label">جایگزینی گروهی سود قبلی به جدید</span>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="number"
                  className="admin-settings-search"
                  value={oldPercent}
                  onChange={(e) => setOldPercent(Number(e.target.value) || 0)}
                  placeholder="قبلی"
                />
                <input
                  type="number"
                  className="admin-settings-search"
                  value={newPercent}
                  onChange={(e) => setNewPercent(Number(e.target.value) || 0)}
                  placeholder="جدید"
                />
              </div>
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <label className="admin-button secondary" style={{ cursor: "pointer" }}>
              <FileUp aria-hidden="true" /> انتخاب فایل CSV
              <input
                hidden
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void onFile(event.target.files?.[0])}
              />
            </label>
            <button
              className="admin-button"
              type="button"
              onClick={() => void runLiveCompareSync()}
              disabled={syncing}
            >
              <Play aria-hidden="true" />{" "}
              {syncing ? "در حال مقایسه" : "تأیید و شروع درون‌ریزی و مقایسه زنده"}
            </button>
            <button
              className="admin-button secondary"
              type="button"
              onClick={() => void runCatalogDiagnostics()}
            >
              <ShieldCheck aria-hidden="true" /> بررسی سلامت قیمت سایه و کاتالوگ
            </button>
            <button
              className="admin-button secondary"
              type="button"
              onClick={() => void runPriceRecovery()}
            >
              <RefreshCw aria-hidden="true" /> بازگردانی قیمت‌های صفرشده و اصلاح سود
            </button>
          </div>

          <p className="admin-local-help" style={{ marginTop: 10 }} role="status" aria-live="polite">
            {fileName ? `${fileName} | ` : ""}
            {message}
          </p>

          {comparison && (
            <div className="admin-kpis" style={{ marginTop: 14 }}>
              <div className="admin-kpi">
                <span>تغییرات قیمت شناسایی‌شده</span>
                <div className="admin-kpi-value">{toPersianDigits(comparison.priceChangesCount)}</div>
              </div>
              <div className="admin-kpi">
                <span>تغییرات وضعیت موجودی</span>
                <div className="admin-kpi-value">{toPersianDigits(comparison.stockChangesCount)}</div>
              </div>
              <div className="admin-kpi">
                <span>کالاهای جدید آماده ساخت</span>
                <div className="admin-kpi-value">{toPersianDigits(comparison.newItemsCount)}</div>
              </div>
              <div className="admin-kpi">
                <span>کلیدهای مبهم قرنطینه‌شده</span>
                <div className="admin-kpi-value">{toPersianDigits(comparison.ambiguousKeysCount)}</div>
              </div>
            </div>
          )}

          {diagnostics && (
            <pre
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                background: "#0f172a",
                color: "#e2e8f0",
                fontSize: 12,
                overflowX: "auto",
                direction: "ltr",
              }}
            >
              {JSON.stringify(diagnostics, null, 2)}
            </pre>
          )}

          {recoveryInfo && (
            <pre
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                background: "#064e3b",
                color: "#ecfdf5",
                fontSize: 12,
                overflowX: "auto",
                direction: "ltr",
              }}
            >
              {JSON.stringify(recoveryInfo, null, 2)}
            </pre>
          )}
        </div>

        {rows.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {row.map((cell, cellIndex) =>
                      index === 0 ? (
                        <th key={cellIndex}>{cell}</th>
                      ) : (
                        <td key={cellIndex}>{cell}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
