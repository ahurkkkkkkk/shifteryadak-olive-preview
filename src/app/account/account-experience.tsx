// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Gift,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  Printer,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Trash2,
  Truck,
  UserCheck,
} from "lucide-react";
import type { DemoProduct } from "@shiftery/contracts";
import { IRAN_PROVINCES_AND_CITIES, getCitiesForProvince } from "@/lib/iran-locations";
import { fetchTapinGeo, type TapinGeoProvince } from "@/lib/tapin";
import LocationPicker from "../shipping/location-picker";
import { formatPublicOrderNumber } from "@/lib/order-number";
import { useDemoCart } from "../cart/cart-context";
import { useDemoOrders } from "../orders/demo-orders-context";
import ProductArt from "../shopping/product-art";
import { VISITED_PARTS_STORAGE_KEY, type LocalVisitedPart } from "../product/[slug]/visit-tracker";

export type SavedUserAddress = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  postalCode: string;
  address: string;
  isDefault?: boolean;
  addressLine?: string;
  provinceCode?: number | null;
  cityCode?: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type MigratedOrderItem = {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPriceToman: number;
};

export type MigratedOrder = {
  id: string;
  orderNumber?: string;
  legacyOrderId?: number;
  createdAt: string;
  createdAtMs?: number;
  reservationExpiresAtMs?: number;
  stockReserved?: boolean;
  status: string;
  payment?: string;
  paymentMethod?: string;
  paymentMethodTitle?: string;
  shippingMethod?: string;
  shippingCostToman?: number;
  trackingCode?: string;
  totalToman: number;
  customer?: string;
  phone?: string;
  email?: string;
  items: MigratedOrderItem[];
  delivery?: {
    recipientName?: string;
    phone?: string;
    province?: string;
    city?: string;
    postalCode?: string;
    address?: string;
    email?: string;
    nationalCode?: string;
    customerNote?: string;
  };
};

export type AuthenticatedUserSession = {
  authVersion?: 1;
  authenticatedAt?: string;
  phone: string;
  sessionToken?: string;
  fullName: string;
  loyaltyPoints: number;
  addresses: SavedUserAddress[];
  orders: MigratedOrder[];
  usedCoupons?: string[];
};

export const AUTH_STORAGE_KEY = "shiftery-auth-user-v1";
export const USED_COUPONS_STORAGE_KEY = "shiftery-used-coupons-v1";

/** Guarantee the persisted session carries the metadata the checkout hydration
 * validates, so a signed-in customer is never bounced back to the OTP gate
 * (and never charged a repeat SMS) after leaving and returning
 * (Author: @mabae / ahura). */
export function withAuthSessionMeta(session: AuthenticatedUserSession): AuthenticatedUserSession {
  const verifiedAt = Date.parse(session.authenticatedAt ?? "");
  return {
    ...session,
    authVersion: 1,
    authenticatedAt: Number.isFinite(verifiedAt) ? session.authenticatedAt : new Date().toISOString(),
  };
}

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";
const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
function formatInvoiceDate(value?: string): string {
  if (!value) return "ثبت نشده";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "ثبت نشده";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "short", timeZone: "Asia/Tehran" }).format(date);
}

function formatInvoicePayment(order: MigratedOrder): string {
  if (order.paymentMethodTitle?.trim()) return order.paymentMethodTitle;
  const key = (order.paymentMethod || order.payment || "").trim().toLowerCase();
  if (["saman-swi", "swi", "saman-sep", "saman", "sep"].includes(key)) return "درگاه بانک سامان";
  if (["bajetpay", "bajet"].includes(key)) return "درگاه بانکی باجت پی";
  return order.paymentMethod || order.payment || "ثبت نشده";
}

const toEnglishDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (digit) => String(persianDigits.indexOf(digit)));

export default function AccountExperience() {
  const router = useRouter();
  const {
    orders: localOrders,
    hydrated,
  } = useDemoOrders();
  const {
    add: addToCart,
    savedForLater,
    moveToActiveCart,
    removeSavedForLater,
    wishlist,
    toggleWishlist,
  } = useDemoCart();
  const [session, setSession] = useState<AuthenticatedUserSession | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [activeTab, setActiveTab] = useState<
    "orders" | "visited" | "addresses" | "club" | "wishlist" | "saved"
  >("orders");
  const [visitedParts, setVisitedParts] = useState<LocalVisitedPart[]>([]);

  // Resolved products for Wishlist & Save-for-Later
  const [resolvedProducts, setResolvedProducts] = useState<Map<string, DemoProduct>>(new Map());

  // Invoice Factor & Postal Tracking Modal State
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<MigratedOrder | null>(null);
  const [invoiceMeta, setInvoiceMeta] = useState<{
    totalWordsFa?: string;
    barcodeSvg?: string;
  } | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | "processing" | "processed" | "completed" | "cancelled"
  >("all");
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<{
    orderId: string;
    trackingCode: string;
    shippingMethod: string;
    status: string;
  } | null>(null);

  // Loyalty Redemption State
  const [redeemedCoupons, setRedeemedCoupons] = useState<
    Array<{ code: string; discountToman: number }>
  >([]);
  const [usedCouponsList, setUsedCouponsList] = useState<string[]>([]);
  const [redeemingPoints, setRedeemingPoints] = useState(false);

  // New Address Form State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState("منزل");
  const [addrRecipient, setAddrRecipient] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrProvince, setAddrProvince] = useState("تهران");
  const [addrCity, setAddrCity] = useState("تهران");
  const [addrPostalCode, setAddrPostalCode] = useState("");
  const [addrLine, setAddrLine] = useState("");
  const [addrDefault, setAddrDefault] = useState(true);
  const [addrProvinceCode, setAddrProvinceCode] = useState<number | null>(null);
  const [addrCityCode, setAddrCityCode] = useState<number | null>(null);
  const [addrLatitude, setAddrLatitude] = useState<number | null>(null);
  const [addrLongitude, setAddrLongitude] = useState<number | null>(null);
  const [geoProvinces, setGeoProvinces] = useState<TapinGeoProvince[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchTapinGeo().then((provinces) => {
      if (!cancelled) setGeoProvinces(provinces);
    });
    return () => { cancelled = true; };
  }, []);

  // Live Tapin tracking refresh whenever the customer opens an order's tracking view.
  const trackingOrderId = selectedTrackingOrder?.orderId;
  const trackingPhone = session?.phone;
  useEffect(() => {
    if (!trackingOrderId || !trackingPhone) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/local/tapin/tracking?order_id=${encodeURIComponent(trackingOrderId)}&phone=${encodeURIComponent(trackingPhone)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data) return;
        const liveBarcode = typeof data.barcode === "string" ? data.barcode.trim() : "";
        const liveStatus = typeof data.statusLabel === "string" ? data.statusLabel : "";
        if (!liveBarcode && !liveStatus) return;
        setSelectedTrackingOrder((curr) =>
          curr && curr.orderId === trackingOrderId
            ? {
                ...curr,
                trackingCode: liveBarcode || curr.trackingCode,
                status: liveStatus || curr.status,
              }
            : curr,
        );
      } catch {
        // Keep the cached values when Tapin is unreachable.
      }
    })();
    return () => { cancelled = true; };
  }, [trackingOrderId, trackingPhone]);

  useEffect(() => {
    if (geoProvinces.length === 0) return;
    const prov = geoProvinces.find((p) => p.title === addrProvince);
    if (!prov) return;
    setAddrProvinceCode((curr) => curr ?? prov.code);
    const city = prov.cities.find((c) => c.title === addrCity);
    setAddrCityCode((curr) => curr ?? city?.code ?? null);
  }, [geoProvinces, addrProvince, addrCity]);

  useEffect(() => {
    const idsToResolve = Array.from(
      new Set([...wishlist, ...savedForLater.map((s) => s.productId)]),
    ).filter((id) => !resolvedProducts.has(id));
    if (idsToResolve.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/local/catalog/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToResolve }),
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { products?: DemoProduct[] };
        if (!cancelled && Array.isArray(data.products)) {
          setResolvedProducts((prev) => {
            const next = new Map(prev);
            for (const p of data.products ?? []) next.set(p.id, p);
            return next;
          });
        }
      } catch {
        // Ignore network errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wishlist, savedForLater, resolvedProducts]);

  async function handleRedeemLoyaltyPoints() {
    if (!session || session.loyaltyPoints < 100) {
      setStatusMsg("حداقل ۱۰۰ امتیاز برای صدور کد تخفیف ۱۰۰٬۰۰۰ تومانی نیاز است");
      return;
    }
    setRedeemingPoints(true);
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "redeem_loyalty",
          phone: session.phone,
          pointsToRedeem: 100,
          sessionToken: session.sessionToken,
        }),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.ok || typeof data.couponCode !== "string") {
        setStatusMsg(data?.message || "صدور کد تخفیف انجام نشد لطفا دوباره تلاش کنید");
        return;
      }
      const couponCode = data.couponCode;
      const nextBalance = Number(data.remainingPoints);
      const updated: AuthenticatedUserSession = {
        ...session,
        loyaltyPoints: nextBalance,
      };
      setSession(updated);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      setRedeemedCoupons((prev) => [{ code: couponCode, discountToman: 100_000 }, ...prev]);
      setStatusMsg(`کد تخفیف ۱۰۰٬۰۰۰ تومانی ${couponCode} صادر شد و آماده استفاده در تسویه‌حساب است`);
    } catch {
      setStatusMsg("اتصال برقرار نشد و امتیازی کم نشده است لطفا دوباره تلاش کنید");
    } finally {
      setRedeemingPoints(false);
    }
  }

  useEffect(() => {
    try {
      const rawVisited = window.localStorage.getItem(VISITED_PARTS_STORAGE_KEY);
      if (rawVisited) {
        const parsedV = JSON.parse(rawVisited) as LocalVisitedPart[];
        if (Array.isArray(parsedV)) {
          setVisitedParts(parsedV);
        }
      }
    } catch {}
    try {
      const rawUsed = window.localStorage.getItem(USED_COUPONS_STORAGE_KEY);
      if (rawUsed) {
        const parsedUsed = JSON.parse(rawUsed);
        if (Array.isArray(parsedUsed)) {
          setUsedCouponsList(parsedUsed.map((c) => String(c).toUpperCase()));
        }
      }
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as AuthenticatedUserSession;
      if (parsed && typeof parsed.phone === "string" && parsed.phone.length >= 10) {
        setSession(parsed);
        if (Array.isArray(parsed.usedCoupons)) {
          setUsedCouponsList((prev) =>
            Array.from(new Set([...prev, ...parsed.usedCoupons!.map((c) => String(c).toUpperCase())])),
          );
        }
        setPhoneInput(parsed.phone);
        void refreshProfile(parsed.phone, parsed.sessionToken);
      }
    } catch {
      // Ignore invalid local storage
    }
  }, []);

  async function refreshProfile(targetPhone: string, sessionToken?: string) {
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "get_profile", phone: targetPhone, sessionToken }),
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.found) {
        // Preserve the existing session metadata (authVersion/authenticatedAt/
        // usedCoupons) so refreshing the profile never invalidates the login
        // (Author: @mabae / ahura).
        let existing: Partial<AuthenticatedUserSession> = {};
        try {
          existing = JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) ?? "{}") as Partial<AuthenticatedUserSession>;
        } catch {
          existing = {};
        }
        const updated: AuthenticatedUserSession = withAuthSessionMeta({
          ...existing,
          phone: data.phone ?? targetPhone,
          sessionToken: sessionToken ?? existing.sessionToken,
          fullName: data.user?.fullName || "کاربر شیفتر یدک",
          loyaltyPoints: data.loyaltyPointsBalance ?? 0,
          addresses: Array.isArray(data.addresses) ? data.addresses : [],
          orders: Array.isArray(data.orders) ? data.orders : [],
        });
        setSession(updated);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {
      // Keep cached session
    }
  }

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault();
    const cleanPhone = toEnglishDigits(phoneInput).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setStatusMsg("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود");
      return;
    }
    setLoadingOtp(true);
    setStatusMsg("در حال ارسال کد تایید پیامکی");
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "otp_request", phone: cleanPhone }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setOtpSent(true);
        setOtpCode("");
        const welcomeName = data.existingUserName ? ` (${data.existingUserName})` : "";
        setStatusMsg(`کد تایید ۴ رقمی از طریق سامانه پیامکی ملی‌پیامک به شماره ${cleanPhone}${welcomeName} ارسال شد`);
      } else {
        setStatusMsg(data.message ?? "ارسال کد تایید با خطا مواجه شد");
      }
    } catch {
      setStatusMsg("خطا در ارتباط با سامانه پیامکی لطفا دوباره تلاش کنید");
    } finally {
      setLoadingOtp(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    const cleanPhone = toEnglishDigits(phoneInput).replace(/[\s-]/g, "");
    const cleanCode = toEnglishDigits(otpCode).trim();
    if (cleanCode.length < 4) {
      setStatusMsg("لطفا کد تایید پیامکی را وارد کنید");
      return;
    }
    setLoadingOtp(true);
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "otp_verify", phone: cleanPhone, code: cleanCode }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        const nextSession: AuthenticatedUserSession = withAuthSessionMeta({
          phone: data.phone ?? cleanPhone,
          sessionToken: typeof data.sessionToken === "string" ? data.sessionToken : undefined,
          fullName: data.user?.fullName || "کاربر شیفتر یدک",
          loyaltyPoints: data.loyaltyPointsBalance ?? 145,
          addresses: Array.isArray(data.addresses) ? data.addresses : [],
          orders: Array.isArray(data.orders) ? data.orders : [],
        });
        setSession(nextSession);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
        window.dispatchEvent(new Event("shiftery-auth-changed"));
        setAddrRecipient(nextSession.fullName);
        setAddrPhone(nextSession.phone);
        setStatusMsg(`خوش آمدید ${nextSession.fullName} اطلاعات حساب و سوابق خرید شما بازیابی شد`);
      } else {
        setStatusMsg(data.message ?? "کد تایید واردشده معتبر نیست");
      }
    } catch {
      setStatusMsg("خطا در ارتباط با سرور لطفا دوباره تلاش کنید");
    } finally {
      setLoadingOtp(false);
    }
  }

  function handleLogout() {
    setSession(null);
    setOtpSent(false);
    setOtpCode("");
    setStatusMsg("");
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    void fetch("/api/local/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    window.dispatchEvent(new Event("shiftery-auth-changed"));
  }

  async function handleSaveAddress(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (!addrRecipient.trim() || !addrProvince.trim() || !addrCity.trim() || !addrLine.trim()) {
      setStatusMsg("لطفا نام گیرنده، استان، شهر و نشانی دقیق پستی را وارد کنید");
      return;
    }
    const cleanPostal = toEnglishDigits(addrPostalCode).replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(cleanPostal)) {
      setStatusMsg("کد پستی ۱۰ رقمی الزامی است؛ لطفاً کد پستی ۱۰ رقمی معتبر وارد کنید");
      return;
    }
    setSavingAddress(true);
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_address",
          phone: session.phone,
          sessionToken: session.sessionToken,
          label: addrLabel || "نشانی منتخب",
          recipientName: addrRecipient.trim(),
          recipientPhone: toEnglishDigits(addrPhone || session.phone).trim(),
          province: addrProvince.trim(),
          city: addrCity.trim(),
          postalCode: toEnglishDigits(addrPostalCode).trim(),
          address: addrLine.trim(),
          isDefault: addrDefault,
          latitude: addrLatitude,
          longitude: addrLongitude,
        }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.saved && Array.isArray(data.addresses)) {
        const updated: AuthenticatedUserSession = {
          ...session,
          addresses: data.addresses,
        };
        setSession(updated);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
        setShowAddressModal(false);
        setAddrLine("");
        setAddrPostalCode("");
        setAddrLatitude(null);
        setAddrLongitude(null);
        setStatusMsg("نشانی جدید با موفقیت در حساب کاربری شما ذخیره شد");
      }
    } catch {
      setStatusMsg("ذخیره نشانی با خطا مواجه شد");
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleDeleteAddress(addressId: string) {
    if (!session) return;
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_address",
          phone: session.phone,
          sessionToken: session.sessionToken,
          addressId,
        }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.deleted && Array.isArray(data.addresses)) {
        const updated: AuthenticatedUserSession = {
          ...session,
          addresses: data.addresses,
        };
        setSession(updated);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {
      // Ignore error
    }
  }

  function isOrderUnpaidPending(status: string): boolean {
    const s = (status || "").toLowerCase();
    return (
      s.includes("انتظار پرداخت") ||
      s === "pending" ||
      s === "on-hold" ||
      s.includes("pending payment")
    );
  }

  function isOrderFailedOrExpired(status: string): boolean {
    const s = (status || "").toLowerCase();
    return s.includes("ناموفق") || s.includes("انقضا") || s.includes("failed");
  }

  function handleContinuePurchase(order: MigratedOrder) {
    for (const item of order.items) {
      const targetId = item.productId || item.sku;
      if (targetId) {
        for (let i = 0; i < Math.max(1, item.quantity); i += 1) {
          addToCart(String(targetId), 999);
        }
      }
    }
    setSelectedInvoiceOrder(null);
    router.push(`/checkout?resumeOrder=${encodeURIComponent(order.id)}`);
  }

  const combinedOrders = useMemo(() => {
    const map = new Map<string, MigratedOrder>();
    for (const order of localOrders) {
      // Server already scopes orders to the signed-in account (customerId);
      // the delivery contact number may differ (Author: @mabae / ahura).
      map.set(order.id, order);
    }
    for (const order of session?.orders ?? []) {
      if (!map.has(order.id)) {
        map.set(order.id, order);
      }
    }
    return Array.from(map.values());
  }, [localOrders, session]);

  if (!hydrated) {
    return (
      <div className="shopping-loading" role="status">
        <span className="shopping-skeleton" />
        در حال بارگذاری اطلاعات حساب کاربری
      </div>
    );
  }

  if (!session) {
    return (
      <section className="shifter-otp-auth-card shifter-animated-card" aria-label="ورود با کد یکبار مصرف">
        <div className="shifter-otp-auth-brand">
          <span className="shifter-brand-logo-wrap" style={{ width: 54, height: 54, flexShrink: 0 }}>
            <img src="/shiftery-logo.png" alt="شیفتر یدک" width={40} height={40} />
          </span>
          <div>
            <span className="shopping-eyebrow">ورود امن بدون رمز عبور</span>
            <h2>ورود یا ثبت‌نام با شماره موبایل</h2>
            <p>
              شماره همراه خود را وارد کنید تا کد تایید یکبار مصرف برایتان ارسال شود تمامی سفارش‌های قبلی و نشانی‌های شما به صورت خودکار بازیابی می‌شوند
            </p>
          </div>
        </div>

        {!otpSent ? (
          <form className="shifter-otp-form" onSubmit={(e) => void handleRequestOtp(e)}>
            <label className="checkout-field">
              <span>شماره موبایل (۱۱ رقمی)</span>
              <div className="shifter-otp-input-wrap">
                <Smartphone size={18} />
                <input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  required
                  maxLength={15}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="09123456789"
                />
              </div>
            </label>
            <button
              className="shopping-primary-button shifter-cool-btn"
              type="submit"
              disabled={loadingOtp}
            >
              <KeyRound size={17} /> {loadingOtp ? "در حال ارسال کد" : "دریافت کد تایید پیامکی"}
            </button>
          </form>
        ) : (
          <form className="shifter-otp-form" onSubmit={(e) => void handleVerifyOtp(e)}>
            <div className="shifter-otp-sent-banner">
              <span>شماره همراه: <b dir="ltr">{phoneInput}</b></span>
              <button
                type="button"
                className="shifter-otp-change-phone"
                onClick={() => {
                  setOtpSent(false);
                  setStatusMsg("");
                }}
              >
                ویرایش شماره
              </button>
            </div>
            <label className="checkout-field">
              <span>کد تایید ۴ رقمی پیامک‌شده</span>
              <div className="shifter-otp-input-wrap">
                <KeyRound size={18} />
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="۱۲۳۴"
                />
              </div>
            </label>
            <button
              className="shopping-primary-button shifter-cool-btn"
              type="submit"
              disabled={loadingOtp}
            >
              <CheckCircle2 size={17} /> {loadingOtp ? "در حال بررسی" : "تایید کد و ورود به پنل کاربری"}
            </button>
          </form>
        )}

        {statusMsg ? (
          <p className="shifter-otp-status" role="status">
            {statusMsg}
          </p>
        ) : null}

        <div className="shifter-otp-trust-row">
          <span><ShieldCheck size={15} /> بازیابی خودکار ۴٬۰۲۵ حساب کاربری و سوابق خرید</span>
          <span><MapPin size={15} /> انتقال نشانی‌های ثبت‌شده مشتریان</span>
        </div>
      </section>
    );
  }

  return (
    <div className="shifter-user-panel-layout">
      {/* Top User Summary Bar */}
      <section className="shifter-user-hero-card">
        <div className="shifter-user-hero-identity">
          <div className="shifter-user-avatar">
            <UserCheck size={20} />
          </div>
          <div className="shifter-user-hero-meta">
            <h2>{session.fullName}</h2>
            <p dir="ltr" className="shifter-user-phone-badge">{session.phone}</p>
          </div>
        </div>

        <div className="shifter-user-hero-stats">
          <div className="shifter-user-stat-pill">
            <Package size={15} />
            <span>سفارش‌ها:</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(combinedOrders.length)}</strong>
          </div>
          <div className="shifter-user-stat-pill">
            <MapPin size={15} />
            <span>نشانی‌ها:</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(session.addresses.length)}</strong>
          </div>
          <div className="shifter-user-stat-pill">
            <Award size={15} />
            <span>امتیاز باشگاه:</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(session.loyaltyPoints)}</strong>
          </div>
        </div>

        <button
          type="button"
          className="shopping-secondary-button shifter-user-logout"
          onClick={handleLogout}
        >
          <LogOut size={14} /> خروج از حساب
        </button>
      </section>

      {/* Navigation Tabs */}
      <div className="shifter-user-tabs" role="tablist" aria-label="بخش‌های پنل کاربری">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "orders"}
          className={`shifter-user-tab ${activeTab === "orders" ? "active" : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          <Package size={16} />
          <span>سفارش‌ها ({new Intl.NumberFormat("fa-IR").format(combinedOrders.length)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "visited"}
          className={`shifter-user-tab ${activeTab === "visited" ? "active" : ""}`}
          onClick={() => setActiveTab("visited")}
        >
          <Clock3 size={16} />
          <span>بازدیدهای ۱ ساله ({new Intl.NumberFormat("fa-IR").format(visitedParts.length)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "addresses"}
          className={`shifter-user-tab ${activeTab === "addresses" ? "active" : ""}`}
          onClick={() => setActiveTab("addresses")}
        >
          <MapPin size={16} />
          <span>نشانی‌ها ({new Intl.NumberFormat("fa-IR").format(session.addresses.length)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "club"}
          className={`shifter-user-tab ${activeTab === "club" ? "active" : ""}`}
          onClick={() => setActiveTab("club")}
        >
          <Award size={16} />
          <span>باشگاه مشتریان ({new Intl.NumberFormat("fa-IR").format(session.loyaltyPoints)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "wishlist"}
          className={`shifter-user-tab ${activeTab === "wishlist" ? "active" : ""}`}
          onClick={() => setActiveTab("wishlist")}
        >
          <Heart size={16} />
          <span>علاقه‌مندی‌ها ({new Intl.NumberFormat("fa-IR").format(wishlist.length)})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "saved"}
          className={`shifter-user-tab ${activeTab === "saved" ? "active" : ""}`}
          onClick={() => setActiveTab("saved")}
        >
          <Bookmark size={16} />
          <span>خرید بعدی ({new Intl.NumberFormat("fa-IR").format(savedForLater.length)})</span>
        </button>
      </div>

      {statusMsg ? (
        <p className="shopping-live-status" role="status">
          {statusMsg}
        </p>
      ) : null}

      {/* Tab 1: Orders History */}
      {activeTab === "orders" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">سوابق خرید مشتری</span>
              <h2>سفارش‌های قبلی و جاری</h2>
              <p>فهرست کامل سفارش‌های منتقل‌شده از حساب شما به همراه فاکتور و وضعیت مرسوله</p>
            </div>
            <Link className="shifter-order-new-part-btn" href="/search">
              <span>خرید قطعه جدید</span>
              <ArrowLeft aria-hidden="true" size={14} />
            </Link>
          </div>
          <div className="shifter-order-filter-toolbar" role="tablist" aria-label="فیلتر وضعیت سفارش‌ها">
            {(
              [
                {
                  key: "all",
                  label: "همه سفارش‌ها",
                  count: combinedOrders.length,
                },
                {
                  key: "processing",
                  label: "جاری و در حال پردازش",
                  count: combinedOrders.filter((o) => {
                    const st = (o.status || "").toLowerCase();
                    return (
                      !st.includes("پردازش شده") &&
                      !st.includes("لغو") &&
                      !st.includes("مرجوع") &&
                      !st.includes("مسترد") &&
                      !st.includes("تکمیل") &&
                      !st.includes("تحویل شده") &&
                      !st.includes("تحویل داده") &&
                      !st.includes("ناموفق")
                    );
                  }).length,
                },
                {
                  key: "processed",
                  label: "پردازش شده",
                  count: combinedOrders.filter((o) => {
                    const st = (o.status || "").toLowerCase();
                    return (
                      st.includes("پردازش شده") ||
                      st.includes("ارسال شده") ||
                      st.includes("تحویل به پست") ||
                      st.includes("بسته بندی") ||
                      st.includes("processed") ||
                      st.includes("shipped")
                    );
                  }).length,
                },
                {
                  key: "completed",
                  label: "تحویل‌شده",
                  count: combinedOrders.filter((o) => {
                    const st = (o.status || "").toLowerCase();
                    return (
                      st.includes("تکمیل") ||
                      st.includes("تحویل شده") ||
                      st.includes("تحویل داده") ||
                      st.includes("completed")
                    );
                  }).length,
                },
                {
                  key: "cancelled",
                  label: "لغوشده و مرجوعی",
                  count: combinedOrders.filter((o) => {
                    const st = (o.status || "").toLowerCase();
                    return (
                      st.includes("لغو") ||
                      st.includes("مرجوع") ||
                      st.includes("مسترد") ||
                      st.includes("ناموفق") ||
                      st.includes("cancel") ||
                      st.includes("failed")
                    );
                  }).length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={orderStatusFilter === tab.key}
                onClick={() => setOrderStatusFilter(tab.key)}
                className={
                  "shifter-order-filter-pill" +
                  (orderStatusFilter === tab.key ? " is-active" : "")
                }
              >
                <span>{tab.label}</span>
                <span className="shifter-order-filter-count">
                  {new Intl.NumberFormat("fa-IR").format(tab.count)}
                </span>
              </button>
            ))}
          </div>

          {combinedOrders.length === 0 ? (
            <div className="account-empty-state">
              <span className="cart-empty-icon">
                <Package aria-hidden="true" size={26} />
              </span>
              <h3>هنوز سفارشی برای این شماره ثبت نشده است</h3>
              <p>پس از ثبت سفارش وضعیت پردازش انبار و کد رهگیری پستی در این بخش نمایش داده می‌شود</p>
              <Link className="shopping-primary-button shifter-cool-btn" href="/search">
                مشاهده فروشگاه <ArrowLeft aria-hidden="true" size={16} />
              </Link>
            </div>
          ) : (
            <div className="account-order-list">
              {combinedOrders
                .filter((order) => {
                  if (orderStatusFilter === "all") return true;
                  const st = (order.status || "").toLowerCase();
                  if (orderStatusFilter === "processed") {
                    return (
                      st.includes("پردازش شده") ||
                      st.includes("ارسال شده") ||
                      st.includes("تحویل به پست") ||
                      st.includes("بسته بندی") ||
                      st.includes("processed") ||
                      st.includes("shipped")
                    );
                  }
                  if (orderStatusFilter === "completed") {
                    return (
                      st.includes("تکمیل") ||
                      st.includes("تحویل شده") ||
                      st.includes("تحویل داده") ||
                      st.includes("completed")
                    );
                  }
                  if (orderStatusFilter === "cancelled") {
                    return (
                      st.includes("لغو") ||
                      st.includes("مرجوع") ||
                      st.includes("مسترد") ||
                      st.includes("ناموفق") ||
                      st.includes("cancel") ||
                      st.includes("failed")
                    );
                  }
                  return (
                    !st.includes("پردازش شده") &&
                    !st.includes("لغو") &&
                    !st.includes("مرجوع") &&
                    !st.includes("مسترد") &&
                    !st.includes("تکمیل") &&
                    !st.includes("تحویل شده") &&
                    !st.includes("تحویل داده") &&
                    !st.includes("ناموفق")
                  );
                })
                .map((order) => {
                  const isUnpaid = isOrderUnpaidPending(order.status);
                  const isFailed = isOrderFailedOrExpired(order.status);
                  return (
                <article className="account-order-row" key={order.id}>
                  <div className="account-order-top">
                    <div className="account-order-id-group">
                      <ProductArt
                        sku={order.items[0]?.sku ?? order.id}
                        alt={order.items[0]?.name ?? order.id}
                        className="account-order-icon"
                      />
                      <div className="account-order-meta">
                        <div className="account-order-title-line">
                          <strong dir="ltr">{formatPublicOrderNumber(order.orderNumber, order.id)}</strong>
                          <span
                            className={`order-status-pill ${isUnpaid ? "is-pending-reserve" : isFailed ? "is-failed-expired" : ""}`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <span className="account-order-date">
                          <Clock3 aria-hidden="true" size={12} /> {order.createdAt} ·{" "}
                          {new Intl.NumberFormat("fa-IR").format(order.items.length)} ردیف کالا
                        </span>
                      </div>
                    </div>
                    <div className="account-order-total">
                      <strong>{formatMoney(order.totalToman)}</strong>
                      <small>{order.shippingMethod || "پست پیشتاز"}</small>
                    </div>
                  </div>

                  {isUnpaid ? (
                    <div className="shifter-order-reservation-banner">
                      <div className="shifter-order-reservation-info">
                        <Clock3 size={15} />
                        <span>
                          پرداخت این سفارش هنوز از طرف درگاه تأیید نشده است وضعیت سفارش از سرور خوانده می‌شود
                        </span>
                      </div>
                      <div className="shifter-order-reservation-actions">
                        <button
                          type="button"
                          className="shopping-primary-button shifter-cool-btn"
                          style={{ minHeight: "34px", paddingInline: "14px", fontSize: "12px" }}
                          onClick={() => handleContinuePurchase(order)}
                        >
                          <ShoppingCart size={14} /> ادامه خرید و پرداخت
                        </button>
                      </div>
                    </div>
                  ) : isFailed ? (
                    <div className="shifter-order-reservation-banner is-expired">
                      <div className="shifter-order-reservation-info">
                        <Clock3 size={15} />
                        <span>
                          پرداخت این سفارش ناموفق ثبت شده است اگر مایل باشید می‌توانید دوباره سفارش دهید
                        </span>
                      </div>
                      <button
                        type="button"
                        className="shopping-secondary-button"
                        style={{ minHeight: "32px", paddingInline: "12px", fontSize: "11.5px" }}
                        onClick={() => handleContinuePurchase(order)}
                      >
                        سفارش مجدد اقلام
                      </button>
                    </div>
                  ) : null}

                  <div className="account-order-main">
                    <ul className="shifter-order-items-mini">
                      {order.items.slice(0, 4).map((item, idx) => (
                        <li key={`${order.id}-${idx}`}>
                          <span>{item.name}</span>
                          <small>× {new Intl.NumberFormat("fa-IR").format(item.quantity)}</small>
                        </li>
                      ))}
                      {order.items.length > 4 ? (
                        <li>
                          <small>و {new Intl.NumberFormat("fa-IR").format(order.items.length - 4)} قلم دیگر</small>
                        </li>
                      ) : null}
                    </ul>
                    {order.delivery?.address ? (
                      <small className="account-order-address-note">
                        ارسال به: {order.delivery.province} {order.delivery.city} {order.delivery.address}
                      </small>
                    ) : null}
                  </div>

                  <div className="account-order-actions-bar">
                    {(isUnpaid || isFailed) ? (
                      <button
                        type="button"
                        className="account-order-action-btn is-primary"
                        onClick={() => handleContinuePurchase(order)}
                      >
                        <ShoppingCart size={14} /> ادامه خرید
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="account-order-action-btn"
                      onClick={() => {
                        setSelectedInvoiceOrder(order);
                        setInvoiceMeta(null);
                        const invoiceQuery = new URLSearchParams({
                          amount: String(Math.max(0, Number(order.totalToman) || 0)),
                          orderNumber: formatPublicOrderNumber(order.orderNumber, order.id),
                        });
                        void fetch(
                          `${process.env.NEXT_PUBLIC_API_BASE_URL || ""}/api/v1/parskala/invoice/${encodeURIComponent(order.id)}?${invoiceQuery.toString()}`,
                        )
                          .then((r) => r.json())
                          .then((d) => {
                            if (d) {
                              setInvoiceMeta({
                                totalWordsFa: d.totalWordsFa,
                                barcodeSvg: d.barcodeSvg,
                              });
                            }
                          })
                          .catch(() => null);
                      }}
                    >
                      <FileText size={14} /> مشاهده و چاپ فاکتور
                    </button>
                    <button
                      type="button"
                      className="account-order-action-btn is-primary"
                      onClick={() =>
                        setSelectedTrackingOrder({
                          orderId: formatPublicOrderNumber(order.orderNumber, order.id),
                          trackingCode: (order.trackingCode || "").trim(),
                          shippingMethod: order.shippingMethod || "پست پیشتاز",
                          status: order.status || "تحویل به پست پیشتاز",
                        })
                      }
                    >
                      <Truck size={14} /> کد رهگیری مرسوله
                    </button>
                  </div>
                </article>
                  );
                })}
            </div>
          )}

          {/* Bounded Printable HTML Invoice Factor Modal (`order-factor.php` 1:1) */}
          {selectedInvoiceOrder ? (
            <div
              className="shifter-invoice-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="shifter-invoice-modal-title"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSelectedInvoiceOrder(null);
              }}
            >
              <div className="shifter-invoice-modal-card">
                <div className="shifter-invoice-modal-head">
                  <div>
                    <span className="shopping-eyebrow">صورت‌حساب فروش کالا (فرمت رسمی پارس‌کالا)</span>
                    <h3 id="shifter-invoice-modal-title" style={{ margin: "4px 0 0", fontSize: "15px" }}>
                      فاکتور رسمی سفارش <span dir="ltr">{formatPublicOrderNumber(selectedInvoiceOrder.orderNumber, selectedInvoiceOrder.id)}</span>
                    </h3>
                  </div>
                  <div className="shifter-invoice-modal-actions">
                    {(isOrderUnpaidPending(selectedInvoiceOrder.status) ||
                      isOrderFailedOrExpired(selectedInvoiceOrder.status)) ? (
                      <button
                        type="button"
                        className="shopping-primary-button shifter-cool-btn"
                        style={{ minHeight: "36px", paddingInline: "14px", fontSize: "12px" }}
                        onClick={() => handleContinuePurchase(selectedInvoiceOrder)}
                      >
                        <ShoppingCart size={14} /> ادامه خرید و پرداخت
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="shopping-secondary-button"
                      style={{ minHeight: "36px", paddingInline: "12px", fontSize: "12px" }}
                      onClick={() => window.print()}
                    >
                      <Printer size={14} /> چاپ فاکتور
                    </button>
                    <button
                      type="button"
                      className="shopping-secondary-button"
                      style={{ minHeight: "36px", paddingInline: "12px", fontSize: "12px" }}
                      onClick={() => setSelectedInvoiceOrder(null)}
                    >
                      بستن
                    </button>
                  </div>
                </div>

                {isOrderUnpaidPending(selectedInvoiceOrder.status) ? (
                  <div className="shifter-order-reservation-banner" style={{ marginBottom: "12px" }}>
                    <div className="shifter-order-reservation-info">
                      <Clock3 size={15} />
                      <span>
                        این سفارش در وضعیت <b>در انتظار پرداخت</b> است تا تأیید بانکی به‌روزرسانی وضعیت از سرور نمایش داده می‌شود
                      </span>
                    </div>
                    <button
                      type="button"
                      className="shopping-primary-button shifter-cool-btn"
                      style={{ minHeight: "34px", paddingInline: "14px", fontSize: "12px" }}
                      onClick={() => handleContinuePurchase(selectedInvoiceOrder)}
                    >
                      ادامه خرید
                    </button>
                  </div>
                ) : null}

                <div className="shifter-invoice-meta-grid">
                  <div>
                    <strong>فروشنده:</strong> فروشگاه اینترنتی شیفتر یدک
                    <br />
                    <strong>استان و شهر:</strong> تهران، تهران
                    <br />
                    <strong>کد پستی:</strong> <span dir="ltr">1339883495</span>
                    <br />
                    <strong>تلفن:</strong> <span dir="ltr">09129240735</span>
                    <br />
                    <strong>نشانی:</strong> مولوی، کوچه شهید جعفر عباسپور، مجتمع تجاری بهمن، طبقه ۱-، واحد ۲۸
                    <br />
                    <strong>ایمیل:</strong> <span dir="ltr">info@shifteryadak.ir</span>
                  </div>
                  <div>
                    <strong>خریدار:</strong> {selectedInvoiceOrder.delivery?.recipientName || selectedInvoiceOrder.customer || session.fullName}
                    <br />
                    <strong>استان و شهر:</strong> {selectedInvoiceOrder.delivery?.province || "ثبت نشده"}، {selectedInvoiceOrder.delivery?.city || "ثبت نشده"}
                    <br />
                    <strong>کد پستی:</strong> <span dir="ltr">{selectedInvoiceOrder.delivery?.postalCode || "ثبت نشده"}</span>
                    <br />
                    <strong>تلفن:</strong> <span dir="ltr">{selectedInvoiceOrder.delivery?.phone || selectedInvoiceOrder.phone || session.phone}</span>
                    {(selectedInvoiceOrder.email || selectedInvoiceOrder.delivery?.email) ? <><br /><strong>ایمیل:</strong> <span dir="ltr">{selectedInvoiceOrder.email || selectedInvoiceOrder.delivery?.email}</span></> : null}
                    <br />
                    <strong>نشانی:</strong> {selectedInvoiceOrder.delivery?.address || "ثبت نشده"}
                    {selectedInvoiceOrder.delivery?.customerNote ? <><br /><strong>یادداشت:</strong> {selectedInvoiceOrder.delivery.customerNote}</> : null}
                  </div>
                  <div>
                    <strong>تاریخ ثبت:</strong> {formatInvoiceDate(selectedInvoiceOrder.createdAt)}
                  </div>
                  <div>
                    <strong>وضعیت سفارش:</strong> {selectedInvoiceOrder.status}
                    <br />
                    <strong>روش ارسال:</strong>{" "}
                    {selectedInvoiceOrder.shippingMethod || "پست پیشتاز"}
                  </div>
                </div>

                <div className="shifter-invoice-table-wrap">
                  <table className="shifter-invoice-table">
                    <thead>
                      <tr>
                        <th>ردیف</th>
                        <th>کد کالا</th>
                        <th>شرح قطعه</th>
                        <th>تعداد</th>
                        <th>مبلغ واحد</th>
                        <th>مبلغ کل</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoiceOrder.items.map((item, idx) => (
                        <tr key={idx}>
                          <td>{new Intl.NumberFormat("fa-IR").format(idx + 1)}</td>
                          <td dir="ltr">{item.sku || item.productId || "-"}</td>
                          <td>{item.name}</td>
                          <td>{new Intl.NumberFormat("fa-IR").format(item.quantity)} عدد</td>
                          <td>{formatMoney(item.unitPriceToman)}</td>
                          <td>
                            {formatMoney(
                              (item as { totalToman?: number }).totalToman ||
                                item.unitPriceToman * item.quantity ||
                                selectedInvoiceOrder.totalToman,
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan={3}><strong>حمل و نقل:</strong> {selectedInvoiceOrder.shippingMethod || "ثبت نشده"}</td>
                        <td colSpan={2}><strong>روش پرداخت:</strong> {formatInvoicePayment(selectedInvoiceOrder)}</td>
                        <td>{formatMoney(Number(selectedInvoiceOrder.shippingCostToman) || 0)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="shifter-invoice-total-bar">
                  <div>
                    <div>
                      مبلغ کل فاکتور
                    </div>
                    {invoiceMeta?.totalWordsFa ? (
                      <small style={{ color: "#334420", fontWeight: 700 }}>
                        مبلغ به حروف: {invoiceMeta.totalWordsFa}
                      </small>
                    ) : null}
                  </div>
                  <strong style={{ color: "#334420", fontSize: "15px" }}>
                    {formatMoney(selectedInvoiceOrder.totalToman)}
                  </strong>
                </div>

                {invoiceMeta?.barcodeSvg ? (
                  <div
                    className="shifter-invoice-barcode-box"
                    dangerouslySetInnerHTML={{ __html: invoiceMeta.barcodeSvg }}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Postal Tracking Barcode Modal (`woocommerce-order-tracker` 1:1) */}
          {selectedTrackingOrder ? (
            <div
              style={{
                marginTop: "18px",
                padding: "16px",
                borderRadius: "6px",
                background: "#f8fafc",
                border: "1px solid #c8d2b6",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <strong style={{ color: "#1d2518", fontSize: "14px" }}>
                    کد رهگیری ۲۴ رقمی مرسوله پستی سفارش {selectedTrackingOrder.orderId}
                  </strong>
                  <p style={{ margin: "4px 0 0", fontSize: "12.5px", color: "#5b6554" }}>
                    وضعیت مرسوله: {selectedTrackingOrder.status} ({selectedTrackingOrder.shippingMethod})
                  </p>
                </div>
                <button
                  type="button"
                  className="shopping-secondary-button"
                  style={{ minHeight: "32px", fontSize: "12px" }}
                  onClick={() => setSelectedTrackingOrder(null)}
                >
                  بستن
                </button>
              </div>
              <div
                style={{
                  marginTop: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                  padding: "10px 12px",
                  borderRadius: "6px",
                  background: "#ffffff",
                  border: "1px solid #dce3ed",
                }}
              >
                <span>
                  بارکد پستی:{" "}
                  {selectedTrackingOrder.trackingCode ? (
                    <b dir="ltr" style={{ color: "#334420" }}>{selectedTrackingOrder.trackingCode}</b>
                  ) : (
                    <b style={{ color: "#b45309" }}>در انتظار صدور بارکد پستی (پس از تحویل به پست نمایش داده می‌شود)</b>
                  )}
                </span>
                <a
                  href={
                    selectedTrackingOrder.trackingCode
                      ? `https://tracking.post.ir/?barcode=${encodeURIComponent(selectedTrackingOrder.trackingCode)}`
                      : "https://tracking.post.ir/"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shopping-primary-button shifter-cool-btn"
                  style={{ minHeight: "34px", paddingInline: "14px", fontSize: "12px" }}
                >
                  استعلام در سامانه رهگیری پست
                </a>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Tab 1.5: 1-Year Visited Parts & Browsing History (`بازدیدهای ۱ ساله`) */}
      {activeTab === "visited" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">نگهداری سوابق به مدت ۱ سال کامل</span>
              <h2>قطعات بازدیدشده و سوابق بررسی شما (۱ ساله)</h2>
              <p>
                تمامی صفحه‌های قطعاتی که در ۱ سال گذشته مشاهده کرده‌اید در این بخش ذخیره می‌شوند تا هر زمان نیاز داشتید به سرعت به آن‌ها دسترسی داشته باشید
              </p>
            </div>
            <Link className="shifter-order-new-part-btn" href="/search">
              <span>جستجوی قطعه جدید</span>
              <ArrowLeft aria-hidden="true" size={14} />
            </Link>
          </div>

          {visitedParts.length === 0 ? (
            <div className="account-empty-state">
              <span className="cart-empty-icon">
                <Clock3 aria-hidden="true" size={26} />
              </span>
              <h3>هنوز قطعه‌ای در لیست بازدیدهای ۱ ساله شما ثبت نشده است</h3>
              <p>با مشاهده هر صفحه محصول، مشخصات و لینک آن به مدت یک سال در این بخش نگهداری می‌شود</p>
              <Link className="shopping-primary-button shifter-cool-btn" href="/search">
                رفتن به سرچ پیشرفته <ArrowLeft aria-hidden="true" size={16} />
              </Link>
            </div>
          ) : (
            <div className="shifter-saved-addresses-grid">
              {visitedParts.map((item) => (
                <article key={item.id + item.visitedAt} className="shifter-saved-address-card shifter-animated-card">
                  <div className="shifter-saved-address-top">
                    <span className="shifter-saved-address-label">
                      <Clock3 size={13} /> بازدید: {item.visitedAtFa || "اخیر"}
                    </span>
                    <span className="shifter-saved-address-badge" dir="ltr">
                      {item.sku}
                    </span>
                  </div>
                  <Link
                    href={`/product/${encodeURIComponent(item.slug || item.id)}`}
                    style={{ color: "#1d2518", textDecoration: "none", fontWeight: 800, fontSize: "13.5px", lineHeight: 1.6 }}
                  >
                    {item.name}
                  </Link>
                  <p style={{ color: "#334420", fontWeight: 900, margin: "6px 0" }}>
                    {item.priceToman > 0 ? formatMoney(item.priceToman) : "مشاهده صفحه محصول"}
                  </p>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "auto", paddingTop: "8px" }}>
                    <Link
                      href={`/product/${encodeURIComponent(item.slug || item.id)}`}
                      className="shopping-primary-button shifter-cool-btn"
                      style={{ minHeight: "36px", paddingInline: "12px", fontSize: "12px" }}
                    >
                      مشاهده و خرید قطعه <ArrowLeft size={14} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 2: Saved Addresses */}
      {activeTab === "addresses" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">دفترچه نشانی‌ها</span>
              <h2>نشانی‌های ذخیره‌شده من</h2>
              <p>نشانی‌های خود را در این بخش مدیریت کنید تا در صفحه تسویه‌حساب با یک کلیک انتخاب شوند</p>
            </div>
            <button
              type="button"
              className="shopping-primary-button shifter-cool-btn"
              onClick={() => {
                setAddrRecipient(session.fullName);
                setAddrPhone(session.phone);
                setShowAddressModal((prev) => !prev);
              }}
            >
              <Plus size={16} /> افزودن نشانی جدید
            </button>
          </div>

          {showAddressModal ? (
            <form className="shifter-address-modal-card shifter-animated-card" onSubmit={(e) => void handleSaveAddress(e)}>
              <h3>ثبت نشانی جدید در حساب کاربری</h3>
              <div className="checkout-field-grid">
                <label className="checkout-field">
                  <span>عنوان نشانی (مثلا منزل یا تعمیرگاه)</span>
                  <input
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="منزل"
                  />
                </label>
                <label className="checkout-field">
                  <span>نام و نام خانوادگی گیرنده *</span>
                  <input
                    required
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    placeholder="نام کامل گیرنده"
                  />
                </label>
                <label className="checkout-field">
                  <span>شماره همراه گیرنده *</span>
                  <input
                    required
                    dir="ltr"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    placeholder="09123456789"
                  />
                </label>
                <label className="checkout-field">
                  <span>استان (مطابق پست ایران) *</span>
                  <select
                    required
                    value={addrProvince || "تهران"}
                    onChange={(e) => {
                      const nextProv = e.target.value;
                      const provCities = getCitiesForProvince(nextProv);
                      setAddrProvince(nextProv);
                      setAddrCity(provCities[0] || nextProv);
                    }}
                  >
                    {IRAN_PROVINCES_AND_CITIES.map((item) => (
                      <option key={item.province} value={item.province}>
                        {item.province}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="checkout-field">
                  <span>شهر / شهرستان *</span>
                  <select
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                  >
                    {getCitiesForProvince(addrProvince || "تهران").map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="checkout-field">
                  <span>کد پستی ۱۰ رقمی * (الزامی)</span>
                  <input
                    dir="ltr"
                    required
                    maxLength={10}
                    value={addrPostalCode}
                    onChange={(e) => setAddrPostalCode(e.target.value)}
                    placeholder="1456789123"
                  />
                </label>
                <label className="checkout-field checkout-field-wide">
                  <span>نشانی دقیق پستی *</span>
                  <textarea
                    required
                    rows={3}
                    value={addrLine}
                    onChange={(e) => setAddrLine(e.target.value)}
                    placeholder="خیابان اصلی کوچه پلاک طبقه و واحد"
                  />
                </label>
                <div className="checkout-field checkout-field-wide">
                  <span>موقعیت دقیق روی نقشه (اختیاری برای ارسال سریع‌تر و دقیق‌تر)</span>
                  <LocationPicker
                    latitude={addrLatitude}
                    longitude={addrLongitude}
                    onChange={(lat, lng) => {
                      setAddrLatitude(lat);
                      setAddrLongitude(lng);
                    }}
                  />
                </div>
              </div>
              <label className="checkout-consent-card" style={{ marginTop: "0.75rem" }}>
                <input
                  type="checkbox"
                  checked={addrDefault}
                  onChange={(e) => setAddrDefault(e.target.checked)}
                />
                <span>
                  <Check size={14} /> انتخاب به عنوان نشانی پیش‌فرض خریدهای بعدی
                </span>
              </label>
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
                <button type="submit" className="shopping-primary-button shifter-cool-btn" disabled={savingAddress}>
                  {savingAddress ? "در حال ذخیره" : "ذخیره نشانی"}
                </button>
                <button
                  type="button"
                  className="shopping-secondary-button"
                  onClick={() => setShowAddressModal(false)}
                >
                  انصراف
                </button>
              </div>
            </form>
          ) : null}

          {session.addresses.length === 0 ? (
            <div className="account-empty-state">
              <span className="cart-empty-icon">
                <MapPin aria-hidden="true" size={26} />
              </span>
              <h3>هنوز نشانی ذخیره‌شده‌ای ندارید</h3>
              <p>با افزودن نشانی در این بخش هنگام خرید نیازی به تایپ مجدد آدرس نخواهید داشت</p>
            </div>
          ) : (
            <div className="shifter-account-two-col">
              {session.addresses.map((addr) => (
                <article
                  key={addr.id}
                  className={`shifter-club-card ${addr.isDefault ? "selected" : ""}`}
                >
                  <div className="shifter-saved-address-top">
                    <span className="shifter-saved-address-label">
                      <MapPin size={14} /> {addr.label || "نشانی ثبت‌شده"}
                    </span>
                    {addr.isDefault ? <span className="shifter-saved-address-badge">پیش‌فرض</span> : null}
                  </div>
                  <p style={{ margin: "6px 0", color: "#1e293b", fontSize: "13.5px", lineHeight: 1.8 }}>
                    {addr.province} {addr.city} {addr.address}
                  </p>
                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", color: "#5b6554", fontSize: "12px" }}>
                    <span>گیرنده: <b>{addr.recipientName}</b></span>
                    <span dir="ltr">{addr.phone}</span>
                    {addr.postalCode ? <span>کد پستی: <b dir="ltr">{addr.postalCode}</b></span> : null}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginTop: "auto", paddingTop: "12px", borderTop: "1px solid #f1f5f9" }}>
                    <Link href="/checkout" className="shopping-secondary-button">
                      استفاده در تسویه‌حساب
                    </Link>
                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => void handleDeleteAddress(addr.id)}
                    >
                      <Trash2 size={15} /> حذف نشانی
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 3: Loyalty Club */}
      {activeTab === "club" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">باشگاه مشتریان شیفتر یدک</span>
              <h2>امتیازهای وفاداری و تبدیل به کد تخفیف</h2>
              <p>به ازای هر ۱۰۰٬۰۰۰ تومان خرید ۱ امتیاز وفاداری در کیف پول شما ذخیره می‌شود</p>
            </div>
            <span className="order-status-pill">
              <Award size={15} /> اعتبار فعلی: {formatMoney(session.loyaltyPoints * 1000)}
            </span>
          </div>
          <div className="shifter-account-two-col">
            <div className="shifter-club-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
                <strong>موجودی امتیاز شما</strong>
                <span className="order-status-pill">هر ۱۰۰ امتیاز = ۱۰۰٬۰۰۰ تومان</span>
              </div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#334420", margin: "4px 0" }}>
                {new Intl.NumberFormat("fa-IR").format(session.loyaltyPoints)} امتیاز
              </div>
              <p style={{ margin: 0, color: "#5b6554", fontSize: "12.5px", lineHeight: 1.8 }}>
                پس از رسیدن موجودی به ۱۰۰ امتیاز می‌توانید آن را به کد تخفیف نقدی بدون محدودیت تبدیل کنید
              </p>
              <div style={{ marginTop: "auto", paddingTop: "10px" }}>
                <button
                  type="button"
                  className="shopping-primary-button shifter-club-action-btn"
                  disabled={redeemingPoints || session.loyaltyPoints < 100}
                  onClick={() => void handleRedeemLoyaltyPoints()}
                >
                  <Gift size={16} />
                  <span>
                    {redeemingPoints
                      ? "در حال صدور کد تخفیف"
                      : session.loyaltyPoints < 100
                        ? `نیاز به ${new Intl.NumberFormat("fa-IR").format(100 - session.loyaltyPoints)} امتیاز بیشتر برای تبدیل`
                        : "تبدیل ۱۰۰ امتیاز به کد تخفیف ۱۰۰٬۰۰۰ تومانی"}
                  </span>
                </button>
              </div>
            </div>

            <div className="shifter-club-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
                <strong>کدهای تخفیف تک‌بارمصرف شما</strong>
                <span className="order-status-pill">هر کد فقط ۱ بار قابل استفاده</span>
              </div>
              {redeemedCoupons.length === 0 ? (
                <div style={{ display: "grid", gap: "6px", marginTop: "6px" }}>
                  {["SHIFTER100", "WELCOME10", "PARSKALA"].map((code) => {
                    const isUsed = usedCouponsList.includes(code);
                    return (
                      <div
                        key={code}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "7px 11px",
                          borderRadius: "8px",
                          background: isUsed ? "#f1f5f9" : "#ebf1df",
                          border: isUsed ? "1px solid #cbd5e1" : "1px solid #c8d2b6",
                          opacity: isUsed ? 0.65 : 1,
                        }}
                      >
                        <strong dir="ltr" style={{ textDecoration: isUsed ? "line-through" : "none", color: isUsed ? "#5b6554" : "#222c1b" }}>
                          {code}
                        </strong>
                        <span style={{ fontSize: "11.5px", fontWeight: 700, color: isUsed ? "#dc2626" : "#334420" }}>
                          {isUsed ? "استفاده‌شده (غیرفعال)" : "فعال · فقط ۱ بار قابل استفاده"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: "8px" }}>
                  {redeemedCoupons.map((c) => {
                    const isUsed = usedCouponsList.includes(c.code.toUpperCase());
                    return (
                      <li
                        key={c.code}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 12px",
                          borderRadius: "10px",
                          background: isUsed ? "#f1f5f9" : "#ebf1df",
                          border: isUsed ? "1px solid #cbd5e1" : "1px solid #749438",
                          opacity: isUsed ? 0.65 : 1,
                        }}
                      >
                        <strong dir="ltr" style={{ textDecoration: isUsed ? "line-through" : "none" }}>{c.code}</strong>
                        <span>{isUsed ? "استفاده‌شده" : `${formatMoney(c.discountToman)} (۱ بار مصرف)`}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div style={{ marginTop: "auto", paddingTop: "10px" }}>
                <Link href="/checkout" className="shopping-secondary-button shifter-club-action-btn">
                  استفاده در صفحه تسویه‌حساب <ArrowLeft size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Tab 4: ParSkala Wishlist (`علاقه‌مندی‌ها`) */}
      {activeTab === "wishlist" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">لیست علاقه‌مندی‌های پارس‌کالا</span>
              <h2>قطعات مورد علاقه من</h2>
              <p>کالاهایی که برای بررسی یا خرید آتی نشان کرده‌اید</p>
            </div>
            <Link className="shopping-secondary-button" href="/compare">
              مشاهده جدول مقایسه قطعات
            </Link>
          </div>
          {wishlist.length === 0 ? (
            <div className="account-empty-state">
              <span className="cart-empty-icon">
                <Heart aria-hidden="true" size={26} />
              </span>
              <h3>لیست علاقه‌مندی‌های شما خالی است</h3>
              <p>در صفحات محصولات می‌توانید قطعات دلخواه خود را به لیست علاقه‌مندی‌ها اضافه کنید</p>
              <Link className="shopping-primary-button shifter-cool-btn" href="/search">
                مشاهده فروشگاه <ArrowLeft size={16} />
              </Link>
            </div>
          ) : (
            <div className="shifter-saved-addresses-grid">
              {wishlist.map((pid) => {
                const product = resolvedProducts.get(pid);
                return (
                  <article key={pid} className="shifter-saved-address-card shifter-animated-card">
                    <strong>{product?.name ?? `قطعه کد ${pid}`}</strong>
                    <p style={{ color: "#0047ff", fontWeight: 800, margin: "6px 0" }}>
                      {product ? formatMoney(product.priceToman) : "در حال بارگذاری قیمت"}
                    </p>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                      <button
                        type="button"
                        className="shopping-primary-button shifter-cool-btn"
                        style={{ minHeight: "36px", paddingInline: "12px", fontSize: "12px" }}
                        disabled={
                          !product ||
                          product.stockStatus !== "in_stock" ||
                          product.quantity <= 0 ||
                          product.priceToman <= 0
                        }
                        onClick={() => {
                          if (
                            !product ||
                            product.stockStatus !== "in_stock" ||
                            product.quantity <= 0 ||
                            product.priceToman <= 0
                          ) {
                            return;
                          }
                          addToCart(pid, Math.max(1, product.quantity));
                          setStatusMsg(product.name + " به سبد خرید اضافه شد");
                        }}
                      >
                        {product &&
                        (product.stockStatus !== "in_stock" ||
                          product.quantity <= 0 ||
                          product.priceToman <= 0) ? (
                          <span>ناموجود</span>
                        ) : (
                          <>
                            <ShoppingCart size={14} /> افزودن به سبد خرید
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="cart-remove-button"
                        onClick={() => toggleWishlist(pid)}
                      >
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Tab 5: ParSkala Next Shopping List (`سبد خرید بعدی`) */}
      {activeTab === "saved" ? (
        <section className="account-orders-panel shifter-animated-card">
          <div className="account-history-head">
            <div>
              <span className="shopping-eyebrow">لیست خرید بعدی پارس‌کالا</span>
              <h2>سبد خرید بعدی من</h2>
              <p>کالاهایی که از سبد خرید فعال برای خرید در زمان دیگر ذخیره کرده‌اید</p>
            </div>
            <Link className="shopping-secondary-button" href="/cart">
              مدیریت کامل در سبد خرید
            </Link>
          </div>
          {savedForLater.length === 0 ? (
            <div className="account-empty-state">
              <span className="cart-empty-icon">
                <Bookmark aria-hidden="true" size={26} />
              </span>
              <h3>کالایی در سبد خرید بعدی شما وجود ندارد</h3>
              <p>در صفحه سبد خرید می‌توانید هر ردیف کالا را به لیست خرید بعدی منتقل کنید</p>
              <Link className="shopping-primary-button shifter-cool-btn" href="/cart">
                رفتن به سبد خرید <ArrowLeft size={16} />
              </Link>
            </div>
          ) : (
            <div className="shifter-saved-addresses-grid">
              {savedForLater.map((item) => {
                const product = resolvedProducts.get(item.productId);
                return (
                  <article key={item.productId} className="shifter-saved-address-card shifter-animated-card">
                    <strong>{product?.name ?? `قطعه کد ${item.productId}`}</strong>
                    <p style={{ margin: "6px 0", fontSize: "13px", color: "#5b6554" }}>
                      تعداد ذخیره‌شده: {new Intl.NumberFormat("fa-IR").format(item.quantity)} عدد
                    </p>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                      <button
                        type="button"
                        className="shopping-primary-button shifter-cool-btn"
                        style={{ minHeight: "36px", paddingInline: "12px", fontSize: "12px" }}
                        onClick={() => {
                          moveToActiveCart(item.productId);
                          setStatusMsg((product?.name ?? "قطعه") + " به سبد خرید فعال منتقل شد");
                        }}
                      >
                        <ShoppingCart size={14} /> انتقال به سبد خرید فعال
                      </button>
                      <button
                        type="button"
                        className="cart-remove-button"
                        onClick={() => removeSavedForLater(item.productId)}
                      >
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
