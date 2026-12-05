// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useDemoCart } from "./cart-context";

export default function CartLink() {
  const { lines, hydrated } = useDemoCart();
  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const formattedCount = hydrated ? new Intl.NumberFormat("fa-IR").format(count) : "۰";

  return (
    <Link
      className="shifter-tool-button shifter-cart-button cart-link"
      href="/cart"
      aria-label={hydrated ? `سبد خرید، ${formattedCount} کالا` : "سبد خرید"}
    >
      <svg className="shifter-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 7h14l1 14H4L5 7Z" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </svg>
      <span className="shifter-cart-count cart-count" aria-live="polite">
        {formattedCount}
      </span>
    </Link>
  );
}
