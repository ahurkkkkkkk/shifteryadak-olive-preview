// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPublicOrderNumber } from "@/lib/order-number";

type PaymentResultClientProps = {
  canceled: boolean;
  orderId: string;
};

export default function PaymentResultClient({ canceled, orderId }: PaymentResultClientProps) {
  const [orderNumber, setOrderNumber] = useState("");

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    void fetch("/api/local/orders", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((payload: unknown) => {
        if (!active || !payload || typeof payload !== "object") return;
        const items = (payload as { items?: unknown }).items;
        if (!Array.isArray(items)) return;
        const order = items.find((item) => item && typeof item === "object" && (
          (item as Record<string, unknown>).id === orderId ||
          (item as Record<string, unknown>).databaseId === orderId
        )) as Record<string, unknown> | undefined;
        if (typeof order?.orderNumber === "string") setOrderNumber(order.orderNumber);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [orderId]);

  return (
    <main className="shopping-page">
      <section className="order-missing-card shifter-animated-card" aria-live="polite">
        <span className="shopping-eyebrow">وضعیت پرداخت سامان</span>
        <h1>{canceled ? "پرداخت از طرف درگاه تایید نشد" : "وضعیت پرداخت در حال بررسی است"}</h1>
        <p>
          {canceled
            ? "سفارش شما پرداخت‌شده ثبت نشده است. اگر مبلغی از حساب کم شده، دوباره پرداخت نکنید و برای بررسی رسید را به پشتیبانی بفرستید."
            : "تایید نهایی پرداخت از بانک هنوز به فروشگاه نرسیده است. برای جلوگیری از پرداخت تکراری، فعلا دوباره پرداخت نکنید و رسید بانکی را نگه دارید."}
        </p>
        {orderId ? (
          <p>
            شماره سفارش: <strong dir="ltr">{formatPublicOrderNumber(orderNumber)}</strong>
          </p>
        ) : null}
        <div className="checkout-empty-actions">
          {orderId ? (
            <Link className="shopping-primary-button shifter-cool-btn" href={`/order-confirmation/${encodeURIComponent(orderId)}`}>
              بررسی وضعیت سفارش
            </Link>
          ) : null}
          <Link className="shopping-secondary-button" href="/account">سفارش‌های من</Link>
        </div>
      </section>
    </main>
  );
}
