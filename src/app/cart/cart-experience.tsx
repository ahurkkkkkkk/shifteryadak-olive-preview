// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  Gift,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import type { DemoProduct } from "@shiftery/contracts";
import { useDemoCart } from "./cart-context";
import { useCartPreview } from "./use-cart-preview";
import ProductArt from "../shopping/product-art";

const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value) + " تومان";

export default function CartExperience({ products }: { products: DemoProduct[] }) {
  const {
    lines,
    savedForLater,
    hydrated,
    add,
    setQuantity,
    remove,
    clear,
    moveToSavedForLater,
    moveToActiveCart,
    moveAllSavedToCart,
    removeSavedForLater,
  } = useDemoCart();
  const [activeTab, setActiveTab] = useState<"cart" | "saved">("cart");
  const [notice, setNotice] = useState("");
  const [undoRemoved, setUndoRemoved] = useState<{
    productId: string;
    quantity: number;
    name: string;
  } | null>(null);
  const undoTimer = useRef<number | null>(null);

  const combinedLinesForLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of lines) map.set(l.productId, l.quantity);
    for (const s of savedForLater) {
      if (!map.has(s.productId)) map.set(s.productId, s.quantity);
    }
    return Array.from(map.entries()).map(([productId, quantity]) => ({ productId, quantity }));
  }, [lines, savedForLater]);

  const quote = useCartPreview(products, lines, hydrated);
  const savedLookup = useCartPreview(products, combinedLinesForLookup, hydrated);
  const productById = savedLookup.productById;

  const currentLines = lines.flatMap((line) => {
    const product = productById.get(line.productId);
    if (!product) return [];
    const maxQty = Math.max(1, Math.min(999, product.quantity));
    return [{ product, quantity: Math.min(maxQty, line.quantity) }];
  });
  const currentSavedLines = savedForLater.flatMap((line) => {
    const product = productById.get(line.productId);
    if (!product) return [];
    const maxQty = Math.max(1, Math.min(999, product.quantity));
    return [{ product, quantity: Math.min(maxQty, line.quantity) }];
  });

  useEffect(() => {
    if (!hydrated) return;
    for (const line of lines) {
      const product = productById.get(line.productId);
      if (product) {
        if (product.stockStatus !== "in_stock" || product.quantity <= 0 || product.priceToman <= 0) {
          remove(line.productId);
          continue;
        }
        const maxQty = Math.max(1, Math.min(999, product.quantity));
        if (line.quantity > maxQty) {
          setQuantity(line.productId, maxQty, maxQty);
        }
      } else if (!savedLookup.resolvingIds && savedLookup.resolvedAttemptedIds.has(line.productId)) {
        remove(line.productId);
      }
    }
  }, [
    hydrated,
    lines,
    productById,
    remove,
    savedLookup.resolvedAttemptedIds,
    savedLookup.resolvingIds,
    setQuantity,
  ]);

  const handleAutoFixCart = () => {
    for (const line of lines) {
      const product = productById.get(line.productId);
      if (!product || product.stockStatus !== "in_stock" || product.quantity <= 0 || product.priceToman <= 0) {
        remove(line.productId);
        continue;
      }
      const maxQty = Math.max(1, Math.min(999, product.quantity));
      if (line.quantity > maxQty) {
        setQuantity(line.productId, maxQty, maxQty);
      }
    }
    setNotice("اقلام ناموجود یا مازاد سبد خرید به‌صورت خودکار اصلاح شدند");
  };

  const totalQuantity = currentLines.reduce((total, line) => total + line.quantity, 0);
  const subtotalToman = quote.subtotalToman;
  const lotDiscountToman = quote.lotDiscountToman;
  const totalToman = quote.totalToman;
  const loyaltyPointsEarned = quote.loyaltyPointsEarned;
  const unknownLines = lines.filter((line) => !productById.has(line.productId));
  const invalidLines = currentLines.filter(
    ({ product }) => product.stockStatus !== "in_stock",
  );
  const canCheckout =
    currentLines.length > 0 &&
    unknownLines.length === 0 &&
    invalidLines.length === 0 &&
    quote.allowCheckout;
  const recommendations = products
    .filter(
      (product) =>
        product.stockStatus === "in_stock" && !lines.some((line) => line.productId === product.id),
    )
    .slice(0, 3);

  useEffect(
    () => () => {
      if (undoTimer.current) window.clearTimeout(undoTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      setNotice("");
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const futuristicHeaderPopup = notice ? (
    <div
      className="shifter-futuristic-toast-popup"
      role="dialog"
      aria-live="polite"
      aria-label="اعلان سبد خرید"
    >
      <div className="shifter-futuristic-toast-glow" aria-hidden="true" />
      <span className="shifter-futuristic-toast-orb" aria-hidden="true">
        <Bookmark size={16} />
      </span>
      <div className="shifter-futuristic-toast-copy">
        <strong>{notice}</strong>
      </div>
      <button
        type="button"
        className="shifter-futuristic-toast-close"
        onClick={() => setNotice("")}
        aria-label="بستن اعلان"
      >
        ×
      </button>
      <span className="shifter-futuristic-toast-bar" key={notice} aria-hidden="true" />
    </div>
  ) : null;

  function removeItem(productId: string, quantity: number, name: string) {
    remove(productId);
    setNotice("");
    setUndoRemoved({ productId, quantity, name });
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndoRemoved(null), 7000);
  }

  function restoreLastRemoved() {
    if (!undoRemoved) return;
    const prod = productById.get(undoRemoved.productId);
    const maxQty = prod ? Math.max(1, Math.min(999, prod.quantity)) : 999;
    add(undoRemoved.productId, maxQty);
    setQuantity(undoRemoved.productId, Math.min(maxQty, undoRemoved.quantity), maxQty);
    setNotice(undoRemoved.name + " دوباره به سبد خرید اضافه شد");
    setUndoRemoved(null);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
  }

  if (!hydrated) {
    return (
      <div className="shopping-loading" role="status">
        <span className="shopping-skeleton" />
        در حال بارگذاری سبد خرید
      </div>
    );
  }

  const tabsHeader = (
    <div className="shifter-cart-tabs-bar">
      <div className="shifter-cart-tabs-group">
        <button
          type="button"
          onClick={() => setActiveTab("cart")}
          className={`shifter-cart-tab-btn ${activeTab === "cart" ? "is-active" : ""}`}
        >
          <ShoppingCart size={15} />
          <span>
            سبد خرید فعال ({new Intl.NumberFormat("fa-IR").format(currentLines.length)})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("saved")}
          className={`shifter-cart-tab-btn ${activeTab === "saved" ? "is-active" : ""}`}
        >
          <Bookmark size={15} />
          <span>
            لیست خرید بعدی ({new Intl.NumberFormat("fa-IR").format(currentSavedLines.length)})
          </span>
        </button>
      </div>
      {activeTab === "saved" && currentSavedLines.length > 0 ? (
        <button
          type="button"
          className="shopping-secondary-button"
          onClick={() => {
            moveAllSavedToCart();
            setActiveTab("cart");
            setNotice("تمامی کالاهای لیست خرید بعدی به سبد خرید فعال منتقل شدند");
          }}
        >
          انتقال همه به سبد خرید فعال
        </button>
      ) : null}
    </div>
  );

  if (activeTab === "saved") {
    return (
      <div className="cart-empty-layout">
        {futuristicHeaderPopup}
        {tabsHeader}
        {currentSavedLines.length === 0 ? (
          <section className="cart-empty-card">
            <span className="cart-empty-icon">
              <Bookmark aria-hidden="true" size={29} />
            </span>
            <span className="shopping-eyebrow">لیست خرید بعدی پارس‌کالا</span>
            <h2>کالایی در لیست خرید بعدی شما وجود ندارد</h2>
            <p>
              می‌توانید اقلام موجود در سبد خرید خود را برای خرید در زمان دیگر به لیست خرید بعدی منتقل
              کنید
            </p>
            <button
              type="button"
              className="shopping-primary-button shifter-cool-btn"
              onClick={() => setActiveTab("cart")}
            >
              بازگشت به سبد خرید فعال <ArrowLeft aria-hidden="true" size={17} />
            </button>
          </section>
        ) : (
          <section className="cart-items-panel" aria-label="لیست خرید بعدی">
            <div className="cart-items-heading">
              <strong>
                {new Intl.NumberFormat("fa-IR").format(currentSavedLines.length)} ردیف کالا در لیست
                خرید بعدی ذخیره شده است
              </strong>
              <span>هر زمان تمایل داشتید به سبد خرید فعال برگردانید</span>
            </div>
            <div className="cart-items-list">
              {currentSavedLines.map(({ product, quantity }) => (
                <article className="cart-item-card shifter-cart-row-card" key={product.id}>
                  <div className="shifter-cart-item-top">
                    <ProductArt
                      sku={product.sku}
                      category={product.category}
                      imageUrl={product.imageUrl}
                      alt={product.name}
                      className="cart-product-art"
                    />
                    <div className="shifter-cart-item-info">
                      <span className="cart-item-brand">{product.brand}</span>
                      <h2>
                        <Link href={`/product/${encodeURIComponent(product.slug)}`}>
                          {product.name}
                        </Link>
                      </h2>
                      <p className="cart-item-meta">
                        <span>
                          کد: <b dir="ltr">{product.sku}</b>
                        </span>
                        <span>
                          تعداد: <b>{new Intl.NumberFormat("fa-IR").format(quantity)} عدد</b>
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="shifter-cart-item-footer">
                    <div className="shifter-cart-item-controls">
                      <button
                        type="button"
                        className="shifter-cart-action-btn is-primary"
                        onClick={() => {
                          moveToActiveCart(
                            product.id,
                            Math.max(1, Math.min(999, product.quantity)),
                          );
                          setNotice(product.name + " به سبد خرید فعال منتقل شد");
                        }}
                      >
                        <ShoppingCart size={14} />
                        <span>انتقال به سبد</span>
                      </button>
                      <button
                        type="button"
                        className="shifter-cart-action-btn is-danger"
                        onClick={() => removeSavedForLater(product.id)}
                      >
                        <Trash2 size={14} />
                        <span>حذف</span>
                      </button>
                    </div>
                    <div className="shifter-cart-item-pricing">
                      <strong className="cart-item-price">{money(product.priceToman)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (!currentLines.length) {
    return (
      <div className="cart-empty-layout">
        {futuristicHeaderPopup}
        {tabsHeader}
        <section className="cart-empty-card">
          <span className="cart-empty-icon">
            <Package aria-hidden="true" size={29} />
          </span>
          <span className="shopping-eyebrow">سبد خرید</span>
          <h2>{lines.length ? "در حال دریافت مشخصات کالاهای سبد" : "سبد خرید شما خالی است"}</h2>
          <p>
            {lines.length
              ? "اگر کالای قدیمی در سبد دارید می‌توانید آن را پاک کنید یا از فروشگاه قطعه جدید انتخاب کنید"
              : "برای شروع قطعه مورد نظرتان را از فروشگاه یا بخش جستجو انتخاب کنید"}
          </p>
          {unknownLines.length ? (
            <button
              className="shopping-secondary-button"
              type="button"
              onClick={() => unknownLines.forEach((line) => remove(line.productId))}
            >
              پاک کردن اقلام ناموجود
            </button>
          ) : null}
          <Link className="shopping-primary-button shifter-cool-btn" href="/shop">
            مشاهده قطعات فروشگاه <ArrowLeft aria-hidden="true" size={17} />
          </Link>
          <span className="cart-empty-assurance">
            <ShieldCheck aria-hidden="true" size={15} /> ضمانت اصالت کالا و ارسال سریع به سراسر ایران
          </span>
        </section>
        {recommendations.length > 0 ? (
          <section className="cart-recommendations" aria-labelledby="cart-recommendations-title">
            <div className="shopping-section-heading">
              <div>
                <span className="shopping-eyebrow">پیشنهاد خرید</span>
                <h2 id="cart-recommendations-title">کالاهای پرفروش</h2>
              </div>
              <Link href="/shop">
                همه محصولات <ArrowLeft aria-hidden="true" size={15} />
              </Link>
            </div>
            <div className="cart-recommendation-grid">
              {recommendations.map((product) => (
                <article className="cart-recommendation shifter-animated-card" key={product.id}>
                  <ProductArt
                    sku={product.sku}
                    category={product.category}
                    imageUrl={product.imageUrl}
                    alt={product.name}
                    className="cart-product-art"
                  />
                  <strong>{product.name}</strong>
                  <span>{money(product.priceToman)}</span>
                  <button
                    className="shopping-secondary-button"
                    type="button"
                    onClick={() => {
                      add(product.id, product.quantity);
                      setNotice(product.name + " به سبد خرید اضافه شد");
                    }}
                  >
                    افزودن به سبد
                  </button>
                </article>
              ))}
            </div>
          </section>
        ) : null}
        {undoRemoved ? (
          <div className="cart-undo-notice" role="status" aria-live="polite">
            <span>{undoRemoved.name} از سبد حذف شد</span>
            <button type="button" onClick={restoreLastRemoved}>
              بازگردانی
            </button>
          </div>
        ) : notice ? (
          <p className="shopping-live-status" role="status" aria-live="polite">
            {notice}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {futuristicHeaderPopup}
      {tabsHeader}
      <div className="cart-layout">
        <section className="cart-items-panel" aria-label="اقلام انتخاب‌شده">
          <div className="cart-items-heading">
            <strong>
              {new Intl.NumberFormat("fa-IR").format(totalQuantity)} کالا در{" "}
              {new Intl.NumberFormat("fa-IR").format(currentLines.length)} ردیف
            </strong>
            <button
              type="button"
              className="shifter-cart-action-btn is-danger"
              onClick={() => {
                clear();
                setNotice("تمامی اقلام سبد خرید فعال خالی شد");
              }}
            >
              <Trash2 size={14} />
              <span>خالی کردن سبد</span>
            </button>
          </div>
          <div className="cart-items-list">
            {currentLines.map(({ product, quantity }) => {
              const maxQuantity = Math.max(1, Math.min(999, product.quantity));
              return (
                <article className="cart-item-card shifter-cart-row-card" key={product.id}>
                  <div className="shifter-cart-item-top">
                    <ProductArt
                      sku={product.sku}
                      category={product.category}
                      imageUrl={product.imageUrl}
                      alt={product.name}
                      className="cart-product-art"
                    />
                    <div className="shifter-cart-item-info">
                      <div className="shifter-cart-brand-row">
                        <span className="cart-item-brand">{product.brand}</span>
                        <span
                          className={
                            "cart-stock-label" +
                            (product.stockStatus === "in_stock" ? " available" : "")
                          }
                        >
                          {product.stockStatus === "in_stock"
                            ? "موجود در انبار"
                            : product.stockStatus === "backorder"
                              ? "سفارشی"
                              : "ناموجود"}
                        </span>
                      </div>
                      <h2>
                        <Link href={`/product/${encodeURIComponent(product.slug)}`}>
                          {product.name}
                        </Link>
                      </h2>
                      <p className="cart-item-meta">
                        <span>
                          کد: <b dir="ltr">{product.sku}</b>
                        </span>
                        <span>
                          دسته: <b>{product.category}</b>
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="shifter-cart-item-footer">
                    <div className="shifter-cart-item-controls">
                      <div className="cart-quantity-control" aria-label={"تعداد " + product.name}>
                        <button
                          type="button"
                          aria-label={"افزایش تعداد " + product.name}
                          disabled={quantity >= maxQuantity}
                          onClick={() => setQuantity(product.id, quantity + 1, maxQuantity)}
                        >
                          <Plus size={14} />
                        </button>
                        <output aria-live="polite">
                          {new Intl.NumberFormat("fa-IR").format(quantity)}
                        </output>
                        <button
                          type="button"
                          aria-label={"کاهش تعداد " + product.name}
                          disabled={quantity <= 1}
                          onClick={() => setQuantity(product.id, quantity - 1, maxQuantity)}
                        >
                          <Minus size={14} />
                        </button>
                      </div>
                      <button
                        className="shifter-cart-action-btn"
                        type="button"
                        onClick={() => {
                          moveToSavedForLater(product.id);
                          setNotice("«" + product.name + "» به خرید بعدی منتقل شد");
                        }}
                      >
                        <Bookmark aria-hidden="true" size={13} />
                        <span>خرید بعدی</span>
                      </button>
                      <button
                        className="shifter-cart-action-btn is-danger"
                        type="button"
                        aria-label={"حذف " + product.name + " از سبد"}
                        onClick={() => removeItem(product.id, quantity, product.name)}
                      >
                        <Trash2 aria-hidden="true" size={14} />
                        <span>حذف</span>
                      </button>
                    </div>
                    <div className="shifter-cart-item-pricing">
                      {quantity > 1 ? (
                        <small className="cart-item-unit-price">
                          واحد: {money(product.priceToman)}
                        </small>
                      ) : null}
                      <strong className="cart-item-price">
                        {money(quote.lineTotalToman(product.id, quantity))}
                      </strong>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {unknownLines.length ? (
            <div className="cart-warning" role="alert">
              <AlertCircle aria-hidden="true" size={17} />
              <span>برخی اقلام قدیمی در انبار موجود نیستند لطفا آن‌ها را حذف کنید</span>
              <button
                type="button"
                className="cart-warning-remove-btn"
                onClick={() => unknownLines.forEach((line) => remove(line.productId))}
              >
                حذف اقلام نامعتبر
              </button>
            </div>
          ) : null}
          {undoRemoved ? (
            <div className="cart-undo-notice" role="status" aria-live="polite">
              <span>{undoRemoved.name} از سبد حذف شد</span>
              <button type="button" onClick={restoreLastRemoved}>
                بازگردانی
              </button>
            </div>
          ) : notice ? (
            <p className="shopping-live-status" role="status" aria-live="polite">
              {notice}
            </p>
          ) : null}
          <Link className="cart-add-more" href="/shop">
            <Plus aria-hidden="true" size={16} /> افزودن کالای دیگر از فروشگاه
          </Link>
        </section>

        <aside className="cart-summary-card" aria-label="صورت‌حساب سبد خرید">
          <span className="shopping-eyebrow">صورت‌حساب</span>
          <h2>خلاصه سبد خرید</h2>
          <div className="cart-summary-row">
            <span>جمع کالاها ({new Intl.NumberFormat("fa-IR").format(totalQuantity)} عدد)</span>
            <strong>{money(subtotalToman)}</strong>
          </div>
          <div className="cart-summary-row muted">
            <span>هزینه ارسال</span>
            <span>{totalToman >= 15_000_000 ? "رایگان" : "محاسبه در مرحله بعد"}</span>
          </div>
          <div className="cart-summary-row shifter-cart-loyalty-row">
            <span className="shifter-cart-loyalty-label">
              <Gift size={14} /> امتیاز باشگاه مشتریان از این خرید
            </span>
            <strong>{new Intl.NumberFormat("fa-IR").format(loyaltyPointsEarned)} امتیاز</strong>
          </div>
          <div className="cart-summary-total">
            <span>مبلغ قابل پرداخت</span>
            <strong>{money(totalToman)}</strong>
          </div>
          <div className="shifter-cart-shipping-box">
            <div className="shifter-cart-shipping-head">
              <span>ارسال رایگان</span>
              <strong>
                {totalToman >= 15_000_000
                  ? "واجد شرایط ارسال رایگان"
                  : `${money(Math.max(0, 15_000_000 - totalToman))} تا ارسال رایگان`}
              </strong>
            </div>
            <div className="shifter-cart-shipping-bar">
              <div
                className="shifter-cart-shipping-fill"
                style={{
                  width: `${Math.min(100, Math.round((totalToman / 15_000_000) * 100))}%`,
                  background: totalToman >= 15_000_000 ? "#334420" : "#465a28",
                }}
              />
            </div>
          </div>
          <p className="cart-summary-caption">
            ارسال سفارش‌های بالای ۱۵ میلیون تومان به سراسر کشور رایگان است
          </p>
          {quote.message ? (
            <p
              className={"cart-quote-note" + (quote.status === "rejected" ? " is-error" : "")}
              role={quote.status === "rejected" ? "alert" : "status"}
              aria-live="polite"
            >
              {quote.message}
            </p>
          ) : null}
          {canCheckout ? (
            <Link
              className="shopping-primary-button cart-checkout-button shifter-cool-btn"
              href="/checkout"
            >
              ادامه جهت تسویه‌حساب <ArrowLeft aria-hidden="true" size={17} />
            </Link>
          ) : (
            <button
              className="shopping-primary-button cart-checkout-button shifter-cool-btn"
              type="button"
              onClick={handleAutoFixCart}
              aria-describedby="cart-fix-note"
            >
              بررسی و اصلاح خودکار موجودی سبد
            </button>
          )}
          {!canCheckout ? (
            <p className="cart-summary-fix-note" id="cart-fix-note">
              برای حذف خودکار اقلام ناموجود و فعال‌سازی تسویه‌حساب روی دکمه بالا بزنید
            </p>
          ) : null}
          <div className="cart-summary-trust">
            <Check aria-hidden="true" size={15} />
            <span>ضمانت سلامت فیزیکی و اصالت تمامی قطعات</span>
          </div>
        </aside>
        <div className="cart-mobile-action" aria-label="ادامه خرید">
          <span>
            <small>مبلغ قابل پرداخت</small>
            <strong>{money(totalToman)}</strong>
          </span>
          {canCheckout ? (
            <Link className="shopping-primary-button shifter-cool-btn" href="/checkout">
              ثبت سفارش <ArrowLeft aria-hidden="true" size={17} />
            </Link>
          ) : (
            <button className="shopping-primary-button" type="button" onClick={handleAutoFixCart}>
              اصلاح خودکار سبد
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
