// Author: @mabae / ahura
"use client";

import { useEffect, useMemo, useState } from "react";
import { demoProducts } from "@shiftery/contracts";
import { Search, Sparkles } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

function norm(value: string) {
  return value.trim().toLocaleLowerCase("fa-IR");
}

interface SmartSearchRemoteItem {
  product_id: number;
  title: string;
  sku: string;
  price: number;
  stock_status: string;
  score: number;
}

export default function SearchSimulation() {
  const [query, setQuery] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [remoteItems, setRemoteItems] = useState<SmartSearchRemoteItem[] | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteStatus, setRemoteStatus] = useState("آماده تست زنده موتور جستجوی هوشمند راست");

  const results = useMemo(
    () =>
      demoProducts.filter((product) => {
        const q = norm(query);
        const nameMatch = q.length > 0 && norm(product.name).includes(q);
        const skuMatch = q.length > 0 && norm(product.sku).includes(q);
        if (product.stockStatus === "out_of_stock" && !nameMatch) return false;
        if (q && !nameMatch && !skuMatch) return false;
        if (sku && !norm(product.sku).includes(norm(sku))) return false;
        if (category && product.category !== category) return false;
        return true;
      }),
    [query, sku, category]
  );

  async function runLiveSmartSearch() {
    setRemoteLoading(true);
    setRemoteStatus("در حال استعلام از موتور Shifter Smart Search در سرور راست");
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category.trim()) params.set("category", category.trim());
      const res = await fetch(`${API_BASE}/api/v1/smart-search/search?${params.toString()}`);
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      setRemoteItems(items);
      setRemoteStatus(`پاسخ موتور جستجوی هوشمند راست دریافت شد (${items.length} نتیجه با امتیازدهی فازی و معنایی)`);
    } catch {
      setRemoteStatus("ارتباط با سرور محلی راست برقرار نشد و نتایج شبیه‌ساز محلی نمایش داده می‌شود");
    } finally {
      setRemoteLoading(false);
    }
  }

  useEffect(() => {
    void runLiveSmartSearch();
  }, []);

  return (
    <section className="admin-card">
      <header className="admin-card-head">
        <div>
          <h2>شبیه‌ساز و تست زنده موتور جستجوی هوشمند (Shifter Smart Search)</h2>
          <p>بررسی امتیازدهی فازی و معنایی و نحوه نمایش کالاهای موجود و ناموجود بر اساس عبارت جستجو و فیلترها</p>
        </div>
        <button className="admin-button secondary" type="button" onClick={() => void runLiveSmartSearch()} disabled={remoteLoading}>
          <Sparkles aria-hidden="true" /> {remoteLoading ? "در حال جستجو" : "استعلام زنده از موتور Rust"}
        </button>
      </header>
      <div className="admin-card-body">
        <div className="admin-local-fields">
          <label className="admin-local-field">
            <span className="admin-local-label">جستجوی نام قطعه یا کد فنی</span>
            <input
              className="admin-settings-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="مثلا کلاه کاسکت یا لنت ترمز یا SHF"
            />
          </label>
          <label className="admin-local-field">
            <span className="admin-local-label">فیلتر کد فنی (SKU)</span>
            <input
              className="admin-settings-search"
              value={sku}
              onChange={(event) => setSku(event.target.value)}
              placeholder="مثلا SHF-CHN-428"
            />
          </label>
          <label className="admin-local-field">
            <span className="admin-local-label">دسته‌بندی</span>
            <select className="admin-settings-search" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">همه دسته‌ها</option>
              {Array.from(new Set(demoProducts.map((product) => product.category))).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="admin-local-help" style={{ marginTop: 10 }}>
          <Search aria-hidden="true" style={{ width: 14, height: 14, display: "inline", marginLeft: 6 }} />
          {remoteStatus}
        </p>
      </div>

      {remoteItems && remoteItems.length > 0 && (
        <div className="admin-table-wrap" style={{ borderBottom: "1px solid #edf0f5" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>نتیجه موتور Rust Smart Search</th>
                <th>کد فنی (SKU)</th>
                <th>امتیاز معنایی و فازی</th>
                <th>وضعیت موجودی</th>
              </tr>
            </thead>
            <tbody>
              {remoteItems.slice(0, 8).map((item) => (
                <tr key={item.product_id}>
                  <td>{item.title}</td>
                  <td>{item.sku}</td>
                  <td>{typeof item.score === "number" ? item.score.toFixed(1) : "100"}</td>
                  <td>
                    <span className="admin-status blue">{item.stock_status === "instock" ? "موجود" : "ناموجود"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>نام محصول</th>
              <th>کد فنی (SKU)</th>
              <th>وضعیت موجودی</th>
              <th>وضعیت نمایش در نتایج</th>
            </tr>
          </thead>
          <tbody>
            {results.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.stockStatus === "in_stock" ? "موجود" : "ناموجود"}</td>
                <td>
                  <span className="admin-status blue">قابل نمایش</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {results.length === 0 && <div className="empty-state" style={{ margin: 14 }}>محصولی با این ترکیب فیلتر یافت نشد</div>}
    </section>
  );
}
