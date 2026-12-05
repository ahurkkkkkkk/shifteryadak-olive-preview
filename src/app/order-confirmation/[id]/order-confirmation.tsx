// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { Check, CircleCheck, Clock3, Package, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDemoCart } from "../../cart/cart-context";
import { useDemoOrders, type DemoOrder } from "../../orders/demo-orders-context";
import ShoppingFlowHeader from "../../shopping/flow-header";
import ProductArt from "../../shopping/product-art";
import { formatPublicOrderNumber } from "@/lib/order-number";

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";

export default function DemoOrderConfirmation({ orderId }: { orderId: string }) {
  const { orders, hydrated, completeOrderPayment } = useDemoOrders();
  const { clear } = useDemoCart();
  const [persistedOrder, setPersistedOrder] = useState<DemoOrder | null>(null);
  const [orderLookupDone, setOrderLookupDone] = useState(false);
  const clearCartRef = useRef(clear);
  const markPaidRef = useRef(completeOrderPayment);
  clearCartRef.current = clear;
  markPaidRef.current = completeOrderPayment;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/local/orders", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json() as { items?: unknown[] };
        const saved = Array.isArray(payload.items)
          ? payload.items.find((value) => value && typeof value === "object" &&
              ((value as Record<string, unknown>).id === orderId || (value as Record<string, unknown>).databaseId === orderId))
          : undefined;
        if (!saved || typeof saved !== "object") return;
        const raw = saved as Record<string, unknown>;
        const status = String(raw.statusCode ?? raw.status ?? "pending");
        const rawItems = Array.isArray(raw.items) ? raw.items : [];
        const deliveryRaw = raw.delivery && typeof raw.delivery === "object" ? raw.delivery as Record<string, unknown> : {};
        const nextOrder: DemoOrder = {
          id: String(raw.id ?? orderId),
          orderNumber: String(raw.orderNumber ?? ""),
          createdAt: String(raw.createdAt ?? ""),
          status,
          payment: String(raw.payment ?? raw.paymentMethod ?? ""),
          paymentMethod: String(raw.paymentMethod ?? raw.payment ?? ""),
          shippingMethod: String(raw.shippingMethod ?? ""),
          shippingCostToman: Number(raw.shippingCostToman ?? 0),
          totalToman: Number(raw.totalToman ?? 0),
          customer: String(raw.customer ?? deliveryRaw.recipientName ?? ""),
          delivery: {
            recipientName: String(deliveryRaw.recipientName ?? ""),
            phone: String(deliveryRaw.phone ?? ""),
            province: String(deliveryRaw.province ?? ""),
            city: String(deliveryRaw.city ?? ""),
            postalCode: String(deliveryRaw.postalCode ?? ""),
            address: String(deliveryRaw.address ?? ""),
          },
          items: rawItems.filter((item): item is Record<string, unknown> => !!item && typeof item === "object").map((item) => ({
            productId: String(item.productId ?? ""),
            name: String(item.name ?? ""),
            sku: String(item.sku ?? ""),
            quantity: Number(item.quantity ?? 0),
            unitPriceToman: Number(item.unitPriceToman ?? 0),
          })),
          persistenceMode: "local-api",
        };
        if (!active) return;
        setPersistedOrder(nextOrder);
        if (status === "processing" || status === "completed") {
          markPaidRef.current(orderId);
          clearCartRef.current();
        } else if (["failed", "cancelled", "refunded"].includes(status)) {
          clearCartRef.current();
        }
      } catch {
        // Keep the locally stored receipt visible if the live order API is unavailable.
      } finally {
        if (active) setOrderLookupDone(true);
      }
    })();
    return () => { active = false; };
  }, [orderId]);

  const order = persistedOrder ?? orders.find((item) => item.id === orderId);
  const itemsSubtotal =
    order?.items.reduce((sum, item) => sum + item.unitPriceToman * item.quantity, 0) ?? 0;
  const shippingCost = order
    ? order.shippingCostToman ?? Math.max(0, order.totalToman - itemsSubtotal)
    : 0;
  const paymentVerified = order?.status === "processing" || order?.status === "completed";
  const paymentFailed = order?.status === "failed" || order?.status === "cancelled";

  if (!hydrated) {
    return (
      <main className="shopping-page">
        <ShoppingFlowHeader step="saved" />
        <div className="shopping-loading" role="status">
          <span className="shopping-skeleton" />
          در حال بارگذاری جزئیات سفارش
        </div>
      </main>
    );
  }

  if (!order && (!hydrated || !orderLookupDone)) {
    return (
      <main className="shopping-page">
        <ShoppingFlowHeader step="saved" />
        <div className="shopping-loading" role="status">
          <span className="shopping-skeleton" />
          در حال بررسی وضعیت سفارش از سامانه فروشگاه
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="shopping-page">
        <ShoppingFlowHeader />
        <section className="order-missing-card shifter-animated-card">
          <span className="cart-empty-icon">
            <Package aria-hidden="true" size={28} />
          </span>
          <span className="shopping-eyebrow">پیگیری سفارش</span>
          <h1>سفارش مورد نظر پیدا نشد</h1>
          <p>می‌توانید از بخش سفارش‌های من فهرست کامل سفارش‌های ثبت‌شده را مشاهده کنید</p>
          <div className="checkout-empty-actions">
            <Link className="shopping-primary-button shifter-cool-btn" href="/account">
              مشاهده سفارش‌های من
            </Link>
            <Link className="shopping-secondary-button" href="/shop">
              بازگشت به فروشگاه
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="shopping-page">
      <ShoppingFlowHeader step="saved" />
      <section className="order-success-card shifter-animated-card" aria-labelledby="order-success-title">
        <span className="order-success-icon">
          <CircleCheck aria-hidden="true" size={30} />
        </span>
        <div className="order-success-copy">
          <span className="shopping-eyebrow">رسید ثبت سفارش</span>
          <h1 id="order-success-title">
            {paymentVerified ? "پرداخت شما با موفقیت تایید شد" : paymentFailed ? "پرداخت سفارش انجام نشد" : "سفارش شما ثبت شد"}
          </h1>
          <p>
            {paymentVerified
              ? "پرداخت توسط بانک سامان تایید شده و سفارش برای آماده‌سازی به انبار می‌رود."
              : paymentFailed
                ? "وضعیت ناموفق سفارش از سامانه فروشگاه دریافت شد. اقلام سبد خرید پاک شده‌اند و می‌توانید سفارش را دوباره ثبت کنید."
                : "وضعیت پرداخت سفارش هنوز تایید نشده است. اگر از درگاه برگشته‌اید و مبلغ از حسابتان کم شده، دوباره پرداخت نکنید و رسید را برای پشتیبانی نگه دارید."}
          </p>
        </div>
        <div className="order-reference">
          <span>شماره سفارش</span>
          <strong dir="ltr">{formatPublicOrderNumber(order.orderNumber, order.id)}</strong>
          <span className="order-reference-date">{order.createdAt}</span>
        </div>
      </section>

      <div className="order-detail-layout">
        <section className="order-detail-card shifter-animated-card" aria-labelledby="order-items-title">
          <div className="shopping-section-heading">
            <div>
              <span className="shopping-eyebrow">فاکتور سفارش</span>
              <h2 id="order-items-title">اقلام خریداری‌شده</h2>
            </div>
            <span className="order-status-pill">
              <Clock3 aria-hidden="true" size={15} />
              {paymentVerified ? "در حال آماده‌سازی انبار" : "در انتظار تایید پرداخت"}
            </span>
          </div>
          <ul className="checkout-item-list order-items-list">
            {order.items.map((item) => (
              <li className="checkout-item-row" key={item.productId}>
                <ProductArt sku={item.sku} alt={item.name} className="cart-product-art" />
                <span className="checkout-item-copy">
                  <strong>{item.name}</strong>
                  <small>
                    {item.sku} · تعداد {new Intl.NumberFormat("fa-IR").format(item.quantity)} عدد
                  </small>
                </span>
                <strong className="checkout-item-total">
                  {formatMoney(item.unitPriceToman * item.quantity)}
                </strong>
              </li>
            ))}
          </ul>
          <div className="order-detail-lines">
            <div>
              <span>جمع کالاها</span>
              <strong>{formatMoney(itemsSubtotal)}</strong>
            </div>
            <div>
              <span>روش ارسال</span>
              <strong>
                {order.shippingMethod} · {shippingCost ? formatMoney(shippingCost) : "رایگان"}
              </strong>
            </div>
            <div>
              <span>روش پرداخت</span>
              <strong>{order.paymentMethod ?? order.payment}</strong>
            </div>
            <div className="checkout-summary-grand">
              <span>مبلغ کل سفارش</span>
              <strong>{formatMoney(order.totalToman)}</strong>
            </div>
          </div>
          {order.delivery ? (
            <section className="order-delivery-card" aria-labelledby="order-delivery-title">
              <div>
                <span className="shopping-eyebrow">آدرس گیرنده</span>
                <h3 id="order-delivery-title">مشخصات تحویل مرسوله</h3>
              </div>
              <p>
                <strong>{order.delivery.recipientName}</strong>
                <span dir="ltr">{order.delivery.phone}</span>
              </p>
              <p>
                {order.delivery.province} {order.delivery.city}
                {order.delivery.postalCode ? (
                  <span> · کد پستی {order.delivery.postalCode}</span>
                ) : null}
              </p>
              <p>{order.delivery.address}</p>
            </section>
          ) : null}
        </section>

        <aside className="order-status-card shifter-animated-card" aria-label="مراحل پردازش سفارش">
          <span className="shopping-eyebrow">پیگیری سفارش</span>
          <h2>مراحل ارسال</h2>
          <ol className="order-status-timeline">
            <li data-state="done">
              <span>
                <Check size={14} />
              </span>
              <div>
                <strong>ثبت سفارش در سیستم</strong>
                <small>سفارش شما دریافت و ثبت شد</small>
              </div>
            </li>
            <li data-state="pending">
              <span>
                <Clock3 size={14} />
              </span>
              <div>
                <strong>بررسی و بسته‌بندی در انبار</strong>
                <small>آماده‌سازی قطعات توسط واحد انبار</small>
              </div>
            </li>
            <li data-state="idle">
              <span>
                <Package size={14} />
              </span>
              <div>
                <strong>تحویل به واحد ارسال</strong>
                <small>ارسال کد رهگیری پستی از طریق پیامک</small>
              </div>
            </li>
          </ol>
          <p className="order-status-disclaimer">
            <ShieldCheck aria-hidden="true" size={15} /> پشتیبانی شیفتر یدک در تمام مراحل کنار شماست
          </p>
        </aside>
      </div>

      <div className="order-next-actions">
        <Link className="shopping-primary-button shifter-cool-btn" href="/shop">
          بازگشت به فروشگاه <span aria-hidden="true">↙</span>
        </Link>
        <Link className="shopping-secondary-button" href="/account">
          مشاهده همه سفارش‌ها در پنل کاربری
        </Link>
      </div>
    </main>
  );
}
