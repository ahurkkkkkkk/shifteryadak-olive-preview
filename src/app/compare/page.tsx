// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowLeftRight, Plus, ShoppingCart, Trash2 } from "lucide-react";
import type { DemoProduct } from "@shiftery/contracts";
import { useDemoCart } from "../cart/cart-context";
import ShoppingFlowHeader from "../shopping/flow-header";
import ProductArt from "../shopping/product-art";

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";

export default function ComparePage() {
  const { compareIds, toggleCompare, add, hydrated } = useDemoCart();
  const [products, setProducts] = useState<DemoProduct[]>([]);
  const [grammarMap, setGrammarMap] = useState<
    Record<string, { country?: string; position?: string; brandLabel?: string }>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DemoProduct[]>([]);
  const [hideIdentical, setHideIdentical] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!hydrated || compareIds.length === 0) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const [res, matrixRes] = await Promise.all([
          fetch("/api/local/catalog/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: compareIds }),
            cache: "no-store",
          }),
          fetch(
            `${process.env.NEXT_PUBLIC_API_BASE_URL || ""}/api/v1/parskala/compare?ids=${encodeURIComponent(compareIds.join(","))}`,
          ).catch(() => null),
        ]);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { products?: DemoProduct[] };
        if (!cancelled && Array.isArray(data.products)) {
          setProducts(data.products);
        }
        if (matrixRes && matrixRes.ok && !cancelled) {
          const mData = await matrixRes.json();
          if (Array.isArray(mData?.items)) {
            const nextMap: Record<
              string,
              { country?: string; position?: string; brandLabel?: string }
            > = {};
            for (const item of mData.items) {
              if (item?.id) {
                nextMap[String(item.id)] = {
                  country: item.country,
                  position: item.position,
                  brandLabel: item.brandLabel,
                };
              }
            }
            setGrammarMap(nextMap);
          }
        }
      } catch {
        // Ignore network errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, compareIds]);

  async function handleQuickCompareSearch(q: string) {
    setSearchQuery(q);
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || ""}/api/v1/products?q=${encodeURIComponent(q.trim())}&limit=6`,
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.items)) {
        setSearchResults(data.items);
      }
    } catch {
      // Ignore search error
    }
  }

  const specRows: Array<{ label: string; values: string[] }> = [
    {
      label: "برند سازنده",
      values: products.map((p) => p.brand || "اصلی"),
    },
    {
      label: "دسته‌بندی تخصصی",
      values: products.map((p) => p.category || "قطعات موتورسیکلت"),
    },
    {
      label: "مدل موتور سازگار",
      values: products.map((p) => p.bikeModel || "عمومی"),
    },
    {
      label: "کشور سازنده",
      values: products.map((p) => {
        const c = grammarMap[p.id]?.country?.trim() || "";
        return c && c !== "کشور سازنده ثبت نشده" && c !== "نامشخص" ? c : "";
      }),
    },
    {
      label: "بخش فنی روی موتورسیکلت",
      values: products.map((p) => grammarMap[p.id]?.position || p.category || "عمومی"),
    },
    {
      label: "کد فنی (SKU)",
      values: products.map((p) => p.sku),
    },
    {
      label: "وضعیت موجودی انبار",
      values: products.map((p) =>
        p.stockStatus === "in_stock"
          ? `موجود (${new Intl.NumberFormat("fa-IR").format(p.quantity)} عدد)`
          : "ناموجود",
      ),
    },
    {
      label: "ضمانت و اصالت",
      values: products.map(() => "ضمانت اصالت و سلامت فیزیکی شیفتر یدک"),
    },
  ];

  const visibleSpecRows = hideIdentical
    ? specRows.filter((row) => new Set(row.values).size > 1)
    : specRows;

  return (
    <main className="shopping-page">
      <ShoppingFlowHeader />
      <div className="shopping-page-heading">
        <div>
          <span className="shopping-eyebrow">مقایسه تخصصی قطعات (پارس‌کالا)</span>
          <h1>جدول مقایسه مشخصات فنی و قیمت قطعات</h1>
          <p>مقایسه هم‌زمان تا ۴ قطعه از نظر کد فنی مدل موتور سازگار موجودی و قیمت روز</p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 14px",
              borderRadius: "12px",
              background: "#f8fbff",
              border: "1px solid #c8d2b6",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={hideIdentical}
              onChange={(e) => setHideIdentical(e.target.checked)}
            />
            <span>فقط نمایش تفاوت‌ها</span>
          </label>
          <Link href="/shop" className="shopping-primary-button shifter-cool-btn">
            <Plus size={16} /> افزودن قطعه دیگر به مقایسه
          </Link>
        </div>
      </div>

      {notice ? (
        <p className="shopping-live-status" role="status">
          {notice}
        </p>
      ) : null}

      <section
        style={{
          marginBottom: "16px",
          padding: "14px 16px",
          borderRadius: "16px",
          background: "#f8fbff",
          border: "1px solid #ebf1df",
          display: "grid",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => void handleQuickCompareSearch(e.target.value)}
            placeholder="جستجوی نام قطعه یا کد فنی برای افزودن فوری به جدول مقایسه"
            style={{
              flex: "1 1 280px",
              padding: "10px 14px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
            }}
          />
        </div>
        {searchResults.length > 0 ? (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                className="shopping-secondary-button"
                style={{ minHeight: "34px", fontSize: "12px", paddingInline: "12px" }}
                onClick={() => {
                  if (!compareIds.includes(item.id)) {
                    toggleCompare(item.id);
                    setNotice(item.name + " به جدول مقایسه اضافه شد");
                  }
                  setSearchQuery("");
                  setSearchResults([]);
                }}
              >
                <Plus size={14} /> {item.name} ({formatMoney(item.priceToman)})
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {products.length === 0 ? (
        <section className="cart-empty-card shifter-animated-card">
          <span className="cart-empty-icon">
            <ArrowLeftRight size={28} />
          </span>
          <h2>هنوز قطعه‌ای برای مقایسه انتخاب نشده است</h2>
          <p>در صفحه هر محصول دکمه مقایسه قطعه را بزنید تا در این جدول قرار بگیرد</p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className="shopping-secondary-button"
              onClick={() => {
                toggleCompare("54773");
                toggleCompare("54759");
              }}
            >
              بارگذاری ۲ قطعه نمونه جهت مقایسه
            </button>
            <Link href="/shop" className="shopping-primary-button shifter-cool-btn">
              مشاهده فروشگاه <ArrowLeft size={16} />
            </Link>
          </div>
        </section>
      ) : (
        <section
          className="shifter-animated-card"
          style={{
            background: "#fff",
            borderRadius: "22px",
            border: "1px solid #ebf1df",
            padding: "20px",
            overflowX: "auto",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "680px" }}>
            <thead>
              <tr>
                <th
                  style={{
                    width: "210px",
                    padding: "14px",
                    textAlign: "right",
                    background: "#f8fbff",
                    border: "1px solid #e2e8f0",
                    color: "#222c1b",
                  }}
                >
                  مشخصه فنی / قطعه
                </th>
                {products.map((product) => (
                  <th
                    key={product.id}
                    style={{
                      padding: "16px",
                      border: "1px solid #e2e8f0",
                      verticalAlign: "top",
                      textAlign: "right",
                    }}
                  >
                    <div style={{ display: "grid", gap: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <ProductArt
                          sku={product.sku}
                          category={product.category}
                          imageUrl={product.imageUrl}
                          alt={product.name}
                          className="cart-product-art"
                        />
                        <button
                          type="button"
                          className="cart-remove-button"
                          onClick={() => toggleCompare(product.id)}
                        >
                          <Trash2 size={15} /> حذف
                        </button>
                      </div>
                      <Link
                        href={`/product/${encodeURIComponent(product.slug)}`}
                        style={{ color: "#1d2518", textDecoration: "none", fontSize: "14px", fontWeight: 800 }}
                      >
                        {product.name}
                      </Link>
                      <strong style={{ color: "#0047ff", fontSize: "16px" }}>
                        {formatMoney(product.priceToman)}
                      </strong>
                      <button
                        type="button"
                        className="shopping-primary-button shifter-cool-btn"
                        style={{ minHeight: "38px", fontSize: "12.5px" }}
                        disabled={
                          product.stockStatus !== "in_stock" ||
                          product.quantity <= 0 ||
                          product.priceToman <= 0
                        }
                        onClick={() => {
                          if (
                            product.stockStatus !== "in_stock" ||
                            product.quantity <= 0 ||
                            product.priceToman <= 0
                          ) {
                            return;
                          }
                          add(product.id, Math.max(1, Math.min(999, product.quantity)));
                          setNotice(product.name + " به سبد خرید اضافه شد");
                        }}
                      >
                        {product.stockStatus !== "in_stock" ||
                        product.quantity <= 0 ||
                        product.priceToman <= 0 ? (
                          <span>ناموجود</span>
                        ) : (
                          <>
                            <ShoppingCart size={14} /> افزودن به سبد خرید
                          </>
                        )}
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleSpecRows.map((row) => (
                <tr key={row.label}>
                  <td
                    style={{
                      padding: "12px 14px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      fontWeight: 800,
                      color: "#334155",
                      fontSize: "13px",
                    }}
                  >
                    {row.label}
                  </td>
                  {row.values.map((val, idx) => (
                    <td
                      key={idx}
                      style={{
                        padding: "12px 14px",
                        border: "1px solid #e2e8f0",
                        fontWeight: 700,
                        color: "#1d2518",
                        fontSize: "13px",
                      }}
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
