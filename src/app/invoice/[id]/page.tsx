// Author: @mabae / ahura
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { checkUserSectionAccess, verifyAdminToken } from "@/lib/admin-auth";
import { formatPublicOrderNumber } from "@/lib/order-number";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import PrintButton from "./print-button";
import styles from "./invoice.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "فاکتور سفارش | شیفتر یدک",
  robots: { index: false, follow: false },
};

type InvoiceLine = {
  productId?: string;
  name?: string;
  sku?: string;
  quantity?: number;
  unitPriceToman?: number;
  lineTotalToman?: number;
};

type InvoiceOrder = {
  id: string;
  databaseId?: string;
  orderNumber?: string;
  customer?: string;
  email?: string;
  buyerEmail?: string;
  phone?: string;
  status?: string;
  totalToman?: number;
  subtotalToman?: number;
  shippingCostToman?: number;
  packagingFeeToman?: number;
  discountToman?: number;
  paymentMethod?: string;
  paymentMethodTitle?: string;
  shippingMethod?: string;
  trackingCode?: string;
  createdAt?: string;
  delivery?: {
    recipientName?: string;
    phone?: string;
    email?: string;
    province?: string;
    city?: string;
    address?: string;
    postalCode?: string;
    nationalCode?: string;
    customerNote?: string;
  };
  items?: InvoiceLine[];
};

type FactorMeta = { barcodeSvg?: string; totalWordsFa?: string };

const seller = {
  name: "فروشگاه اینترنتی شیفتر یدک",
  province: "تهران",
  city: "تهران",
  postalCode: "1339883495",
  phone: "09129240735",
  email: "info@shifteryadak.ir",
  address: "مولوی، کوچه شهید جعفر عباسپور، مجتمع تجاری بهمن، طبقه ۱-، واحد ۲۸",
};

function persianDate(value?: string): string {
  if (!value) return "ثبت نشده";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "ثبت نشده";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(date);
}

function paymentTitle(order: InvoiceOrder): string {
  if (order.paymentMethodTitle?.trim()) return order.paymentMethodTitle;
  const key = (order.paymentMethod || "").trim().toLowerCase();
  if (["saman-swi", "swi", "saman-sep", "saman", "sep"].includes(key)) return "درگاه بانک سامان";
  if (["bajetpay", "bajet"].includes(key)) return "درگاه بانکی باجت پی";
  return order.paymentMethod || "ثبت نشده";
}

async function loadOrder(orderId: string): Promise<InvoiceOrder | null> {
  const apiBase = (process.env.SHIFTERY_API_BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
  const query = new URLSearchParams({ q: orderId, page: "1", limit: "200" });
  const response = await fetch(`${apiBase}/api/v1/admin/orders?${query.toString()}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("order_service_unavailable");
  const payload = (await response.json()) as { items?: InvoiceOrder[] };
  const orders = Array.isArray(payload.items) ? payload.items : [];
  return orders.find((order) => order.id === orderId || order.databaseId === orderId || order.orderNumber === orderId) ?? null;
}

async function loadFactorMeta(order: InvoiceOrder): Promise<FactorMeta> {
  const apiBase = (process.env.SHIFTERY_API_BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
  const publicNumber = formatPublicOrderNumber(order.orderNumber, order.id);
  const query = new URLSearchParams({
    orderNumber: publicNumber,
    amount: String(Math.max(0, Number(order.totalToman) || 0)),
  });
  const response = await fetch(`${apiBase}/api/v1/parskala/invoice/${encodeURIComponent(order.databaseId || order.id)}?${query.toString()}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) return {};
  return (await response.json()) as FactorMeta;
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = (await cookies()).get("shifter_admin_session")?.value;
  const session = token ? verifyAdminToken(token) : null;
  if (!session) redirect("/admin/login");
  if (!checkUserSectionAccess(session, "orders")) redirect("/admin/access-denied");

  let order: InvoiceOrder | null;
  try {
    order = await loadOrder(id);
  } catch {
    return (
      <main className={styles.page} dir="rtl">
        <section className={styles.unavailable} role="alert">
          دریافت اطلاعات فاکتور از سامانه سفارش‌ها موقتاً ممکن نیست. لطفاً دوباره تلاش کنید.
        </section>
      </main>
    );
  }
  if (!order) notFound();

  let factor: FactorMeta = {};
  try {
    factor = await loadFactorMeta(order);
  } catch {
    factor = {};
  }
  const address = [order.delivery?.province, order.delivery?.city, order.delivery?.address]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join("، ");
  const buyerEmail = order.email || order.buyerEmail || order.delivery?.email;
  const lines = order.items || [];

  return (
    <main className={styles.page} dir="rtl">
      <div className={styles.actions}>
        <a href="/admin/orders" className={styles.back}>بازگشت به سفارش‌ها</a>
        <PrintButton />
      </div>
      <article className={styles.invoice}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <img src="/shiftery-logo.png" alt="نشان شیفتر یدک" />
            <div>
              <p className={styles.eyebrow}>فروشگاه اینترنتی شیفتر یدک</p>
              <h1>فاکتور</h1>
            </div>
          </div>
          <div className={styles.numberBlock}>
            <span>شماره فاکتور</span>
            <strong dir="ltr">{toPersianDigits(formatPublicOrderNumber(order.orderNumber, order.id))}</strong>
            {factor.barcodeSvg ? <div className={styles.barcode} dangerouslySetInnerHTML={{ __html: factor.barcodeSvg }} /> : null}
            <span>تاریخ سفارش: {persianDate(order.createdAt)}</span>
          </div>
        </header>

        <section className={styles.customerGrid} aria-label="اطلاعات فروشنده و خریدار">
          <div className={styles.infoCard}>
            <h2>فروشنده</h2>
            <p><b>نام فروشنده:</b> {seller.name}</p>
            <p><b>استان و شهر:</b> {seller.province}، {seller.city}</p>
            <p><b>کد پستی:</b> <span dir="ltr">{seller.postalCode}</span></p>
            <p><b>تلفن:</b> <span dir="ltr">{seller.phone}</span></p>
            <p><b>نشانی:</b> {seller.address}</p>
            <p><b>ایمیل:</b> <span dir="ltr">{seller.email}</span></p>
          </div>
          <div className={styles.infoCard}>
            <h2>خریدار</h2>
            <p><b>خریدار:</b> {order.delivery?.recipientName || order.customer || "ثبت نشده"}</p>
            <p><b>استان:</b> {order.delivery?.province || "ثبت نشده"}</p>
            <p><b>شهر:</b> {order.delivery?.city || "ثبت نشده"}</p>
            <p><b>کد پستی:</b> <span dir="ltr">{order.delivery?.postalCode || "ثبت نشده"}</span></p>
            <p><b>شماره تماس:</b> <span dir="ltr">{order.delivery?.phone || order.phone || "ثبت نشده"}</span></p>
            {buyerEmail ? <p><b>ایمیل:</b> <span dir="ltr">{buyerEmail}</span></p> : null}
            <p><b>نشانی:</b> {address || "ثبت نشده"}</p>
            {order.delivery?.customerNote ? <p><b>یادداشت:</b> {order.delivery.customerNote}</p> : null}
          </div>
        </section>

        <section className={styles.tableWrap} aria-label="اقلام سفارش">
          <table>
            <thead>
              <tr><th>ردیف</th><th>کد کالا</th><th>شرح کالا یا خدمات</th><th>تعداد</th><th>مبلغ واحد</th><th>مبلغ کل</th></tr>
            </thead>
            <tbody>
              {lines.map((item, index) => {
                const quantity = Math.max(1, Number(item.quantity) || 1);
                const unitPrice = Number(item.unitPriceToman) || 0;
                const lineTotal = Number(item.lineTotalToman) || unitPrice * quantity;
                return (
                  <tr key={`${item.productId || item.sku || index}-${index}`}>
                    <td>{toPersianDigits(index + 1)}</td>
                    <td dir="ltr">{item.sku || item.productId || "-"}</td>
                    <td>{item.name || "کالای سفارش"}</td>
                    <td>{toPersianDigits(quantity)}</td>
                    <td>{formatPriceToman(unitPrice)}</td>
                    <td>{formatPriceToman(lineTotal)}</td>
                  </tr>
                );
              })}
              <tr className={styles.shippingRow}>
                <td colSpan={3}>حمل و نقل: {order.shippingMethod || "ثبت نشده"}</td>
                <td colSpan={2}>روش پرداخت: {paymentTitle(order)}</td>
                <td>{formatPriceToman(Number(order.shippingCostToman) || 0)}</td>
              </tr>
              {Number(order.packagingFeeToman) > 0 ? (
                <tr className={styles.shippingRow}>
                  <td colSpan={5}>هزینه بسته‌بندی</td>
                  <td>{formatPriceToman(Number(order.packagingFeeToman) || 0)}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>

        <section className={styles.footerGrid}>
          <div className={styles.paymentInfo}>
            <p><b>وضعیت سفارش:</b> {order.status || "ثبت نشده"}</p>
            {order.trackingCode ? <p><b>کد رهگیری:</b> <span dir="ltr">{order.trackingCode}</span></p> : null}
            {factor.totalWordsFa ? <p><b>مبلغ به حروف:</b> {factor.totalWordsFa}</p> : null}
          </div>
          <dl className={styles.totals}>
            <div><dt>جمع کالاها</dt><dd>{formatPriceToman(Number(order.subtotalToman) || 0)}</dd></div>
            {Number(order.discountToman) > 0 ? <div><dt>تخفیف</dt><dd>{formatPriceToman(Number(order.discountToman) || 0)}</dd></div> : null}
            <div><dt>هزینه حمل و نقل</dt><dd>{formatPriceToman(Number(order.shippingCostToman) || 0)}</dd></div>
            {Number(order.packagingFeeToman) > 0 ? <div><dt>هزینه بسته‌بندی</dt><dd>{formatPriceToman(Number(order.packagingFeeToman) || 0)}</dd></div> : null}
            <div className={styles.payable}><dt>مبلغ کل</dt><dd>{formatPriceToman(Number(order.totalToman) || 0)}</dd></div>
          </dl>
        </section>
      </article>
    </main>
  );
}
