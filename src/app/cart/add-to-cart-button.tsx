// Author: @mabae / ahura
"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag, ShoppingCart } from "lucide-react";
import { useDemoCart } from "./cart-context";

const formatFa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default function AddToCartButton({
  productId,
  maxQuantity = 999,
  disabled = false,
  showStepper = false,
}: {
  productId: string;
  maxQuantity?: number;
  disabled?: boolean;
  showStepper?: boolean;
}) {
  const { add, setQuantity, remove, lines, hydrated } = useDemoCart();
  const [added, setAdded] = useState(false);
  const [pendingQty, setPendingQty] = useState(1);
  const isOutOfStock = disabled || maxQuantity <= 0;
  const currentQuantity = lines.find((line) => line.productId === productId)?.quantity ?? 0;
  const safeMax = Math.max(1, maxQuantity);
  const atLimit = currentQuantity >= safeMax;

  const handleAddWithQty = () => {
    if (isOutOfStock) return;
    const countToAdd = showStepper ? Math.min(safeMax, Math.max(1, pendingQty)) : 1;
    if (currentQuantity > 0) {
      setQuantity(productId, Math.min(safeMax, currentQuantity + countToAdd), safeMax);
    } else {
      add(productId, safeMax);
      if (countToAdd > 1) {
        setQuantity(productId, countToAdd, safeMax);
      }
    }
    setAdded(true);
    window.setTimeout(() => setAdded(false), 3200);
  };

  if (showStepper && !isOutOfStock) {
    const displayQty = currentQuantity > 0 ? currentQuantity : pendingQty;
    return (
      <div className="cart-add-wrap shifter-cart-stepper-group">
        {hydrated && (atLimit || (added && currentQuantity > 0)) ? (
          <Link
            href="/cart"
            className="demo-button in-cart-btn shifter-cool-btn"
            aria-label={`مشاهده سبد خرید (${formatFa(currentQuantity)} عدد در سبد)`}
          >
            <Check aria-hidden="true" size={14} />
            <span>در سبد ({formatFa(currentQuantity)})</span>
          </Link>
        ) : (
          <button
            className={`demo-button shifter-cool-btn ${currentQuantity > 0 ? "has-qty" : ""}`}
            type="button"
            disabled={!hydrated}
            onClick={handleAddWithQty}
          >
            <ShoppingCart aria-hidden="true" size={14} />
            <span>{!hydrated ? "آماده‌سازی" : "افزودن به سبد"}</span>
          </button>
        )}

        <div className="shifter-inline-stepper" aria-label="تنظیم تعداد">
          <button
            type="button"
            aria-label="افزایش تعداد"
            disabled={!hydrated || displayQty >= safeMax}
            onClick={() => {
              if (currentQuantity > 0) {
                setQuantity(productId, Math.min(safeMax, currentQuantity + 1), safeMax);
              } else {
                setPendingQty((q) => Math.min(safeMax, q + 1));
              }
            }}
          >
            <Plus size={13} aria-hidden="true" />
          </button>
          <span>{formatFa(displayQty)}</span>
          <button
            type="button"
            aria-label="کاهش تعداد"
            disabled={!hydrated || (currentQuantity === 0 && pendingQty <= 1)}
            onClick={() => {
              if (currentQuantity > 1) {
                setQuantity(productId, currentQuantity - 1, safeMax);
              } else if (currentQuantity === 1) {
                remove(productId);
              } else {
                setPendingQty((q) => Math.max(1, q - 1));
              }
            }}
          >
            <Minus size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  if (hydrated && !isOutOfStock && (atLimit || (added && currentQuantity > 0))) {
    return (
      <div className="cart-add-wrap">
        <Link
          href="/cart"
          className="demo-button in-cart-btn shifter-cool-btn"
          aria-label={`مشاهده سبد خرید (${formatFa(currentQuantity)} عدد در سبد)`}
        >
          <Check aria-hidden="true" size={14} />
          <span>مشاهده سبد ({formatFa(currentQuantity)})</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-add-wrap">
      <button
        className={`demo-button shifter-cool-btn ${currentQuantity > 0 && !isOutOfStock ? "has-qty" : ""}`}
        type="button"
        disabled={!hydrated || isOutOfStock}
        onClick={handleAddWithQty}
      >
        {!hydrated || isOutOfStock ? null : currentQuantity > 0 ? (
          <ShoppingBag aria-hidden="true" size={14} />
        ) : (
          <ShoppingCart aria-hidden="true" size={14} />
        )}
        <span>
          {!hydrated
            ? "آماده‌سازی"
            : isOutOfStock
              ? "ناموجود"
              : currentQuantity > 0
                ? `افزودن مجدد (${formatFa(currentQuantity)})`
                : "افزودن به سبد"}
        </span>
      </button>
    </div>
  );
}
