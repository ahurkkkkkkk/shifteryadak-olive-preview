// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { IRAN_PROVINCES_AND_CITIES, getCitiesForProvince } from "@/lib/iran-locations";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  Calendar,
  Check,
  CheckCircle2,
  CircleCheck,
  Clock,
  CreditCard,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageSquareCode,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Truck,
  UserCheck,
  XCircle,
} from "lucide-react";
import type { DemoOrderCreateResponse, DemoProduct } from "@shiftery/contracts";
import { useDemoCart } from "../cart/cart-context";
import { useCartPreview } from "../cart/use-cart-preview";
import { useDemoOrders, type DemoDelivery } from "../orders/demo-orders-context";
import ProductArt from "../shopping/product-art";
import {
  AUTH_STORAGE_KEY,
  USED_COUPONS_STORAGE_KEY,
  withAuthSessionMeta,
  type AuthenticatedUserSession,
  type SavedUserAddress,
} from "../account/account-experience";
import { formatPublicOrderNumber } from "@/lib/order-number";
import { fetchTapinGeo, fetchTapinQuote, type TapinGeoProvince } from "@/lib/tapin";
import LocationPicker from "../shipping/location-picker";

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";
const formatRial = (amountToman: number) =>
  new Intl.NumberFormat("fa-IR").format(amountToman * 10) + " ریال";
const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const toEnglishDigits = (value: string) =>
  value.replace(/[۰-۹]/g, (digit) => String(persianDigits.indexOf(digit)));

const emptyDelivery: DemoDelivery = {
  recipientName: "",
  phone: "",
  nationalCode: "",
  province: "تهران",
  city: "تهران",
  postalCode: "",
  address: "",
};

type CheckoutShippingOption = {
  id: string;
  title: string;
  rateToman: number;
  chargeToman: number;
  description?: string;
  zone?: string;
};

function buildDispatchDaysFromTwoDaysLater(): Array<{
  id: string;
  weekday: string;
  dayNum: string;
  month: string;
  badge: string;
}> {
  const days: Array<{
    id: string;
    weekday: string;
    dayNum: string;
    month: string;
    badge: string;
  }> = [];
  const base = new Date();
  let offset = 2; // Start strictly from 2 days after order date (از ۲ روز بعد)
  const badges = [
    "۲ روز بعد · اولین نوبت ارسال",
    "۳ روز بعد · ظرفیت باز",
    "۴ روز بعد · ظرفیت باز",
    "۵ روز بعد · ظرفیت باز",
    "۶ روز بعد · ظرفیت باز",
  ];
  while (days.length < 5 && offset < 14) {
    const dt = new Date(base.getTime() + offset * 86_400_000);
    offset += 1;
    // Skip Friday (5 in JS getDay()) for warehouse dispatch
    if (dt.getDay() === 5) continue;
    try {
      const weekday = new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(dt);
      const dayNum = new Intl.DateTimeFormat("fa-IR", { day: "numeric" }).format(dt);
      const month = new Intl.DateTimeFormat("fa-IR", { month: "long" }).format(dt);
      const id = `${weekday} ${dayNum} ${month}`;
      days.push({
        id,
        weekday,
        dayNum,
        month,
        badge: badges[days.length] || "ظرفیت باز",
      });
    } catch {
      days.push({
        id: `روز ${days.length + 2} بعد از ثبت سفارش`,
        weekday: "روز کاری",
        dayNum: String(days.length + 2),
        month: "ماه جاری",
        badge: badges[days.length] || "ظرفیت باز",
      });
    }
  }
  return days;
}

function validateIranNationalCode(raw: string): boolean {
  const clean = toEnglishDigits(raw).replace(/[\s-]/g, "");
  if (!/^\d{10}$/.test(clean)) return false;
  if (/^(\d)\1{9}$/.test(clean)) return false;
  const digits = clean.split("").map(Number);
  const check = digits[9];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += digits[i] * (10 - i);
  }
  const rem = sum % 11;
  return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem);
}

type GatewaySessionState = {
  stage: "redirecting" | "verifying";
  orderId: string;
  orderNumber?: string;
  gatewayKey: string;
  gatewayTitle: string;
  terminalId?: string;
  token: string;
  amountToman: number;
  amountRial: number;
  redirectUrl: string;
  formAction?: string;
  withPost?: boolean;
  liveTokenIssued?: boolean;
  liveGatewayMessage?: string;
  attemptCount: number;
  previousGatewayTitle?: string;
};

export default function DemoCheckout({ products }: { products: DemoProduct[] }) {
  const router = useRouter();
  const { lines, hydrated: cartHydrated, clear } = useDemoCart();
  const { acceptOrder, hydrated: ordersHydrated } = useDemoOrders();
  const quote = useCartPreview(products, lines, cartHydrated);
  const productById = quote.productById;

  const dispatchDays = useMemo(() => buildDispatchDaysFromTwoDaysLater(), []);

  const [shippingMethod, setShippingMethod] = useState("پست پیشتاز");
  const [shippingMethodKey, setShippingMethodKey] = useState<string>("post_standard");
  const [shippingCost, setShippingCost] = useState(0);
  // Server-driven packaging fee and free-shipping threshold (Author: @mabae / ahura).
  const [packagingFeeToman, setPackagingFeeToman] = useState(70_000);
  const [freeShippingThresholdToman, setFreeShippingThresholdToman] = useState(40_000_000);
  const [shippingOptions, setShippingOptions] = useState<CheckoutShippingOption[]>([]);
  const [shippingQuoteLoading, setShippingQuoteLoading] = useState(true);
  const [shippingQuoteError, setShippingQuoteError] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("درگاه بانک سامان");
  const [paymentMethodKey, setPaymentMethodKey] = useState<string>("saman-swi");
  const [delivery, setDelivery] = useState<DemoDelivery>(emptyDelivery);
  const [confirmed, setConfirmed] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Store-wide purchase switch from the admin panel (Author: @mabae / ahura).
  const [purchasesEnabled, setPurchasesEnabled] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/store/purchase-status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.purchasesEnabled === "boolean") {
          setPurchasesEnabled(data.purchasesEnabled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // User Session & Saved Addresses State (Strictly required for checkout)
  const [session, setSession] = useState<AuthenticatedUserSession | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showNewAddressForm, setShowNewAddressForm] = useState<boolean>(false);
  const [newAddressLabel, setNewAddressLabel] = useState<string>("نشانی منتخب");
  const [saveAddressNotice, setSaveAddressNotice] = useState<string>("");
  const [savingAddress, setSavingAddress] = useState<boolean>(false);

  // Strict OTP Login Gate State
  const [otpPhone, setOtpPhone] = useState<string>("");
  const [otpCode, setOtpCode] = useState<string>("");
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpLoading, setOtpLoading] = useState<boolean>(false);
  const [otpStatus, setOtpStatus] = useState<string>("");
  const [otpError, setOtpError] = useState<boolean>(false);

  // Coupon & Loyalty Points State (ParSkala 1:1 - Single-use enforced)
  const [couponInput, setCouponInput] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<string>("");
  const [couponNotice, setCouponNotice] = useState<string>("");
  const [usedCoupons, setUsedCoupons] = useState<string[]>([]);
  const [redeemLoyalty, setRedeemLoyalty] = useState<boolean>(false);
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState<string>(
    () => dispatchDays[0]?.id || "ارسال از ۲ روز بعد از ثبت سفارش",
  );
  const [getmyfactor, setGetmyfactor] = useState<boolean>(false);
  const [buyerEmail, setBuyerEmail] = useState<string>("");
  const [billingMapAddress, setBillingMapAddress] = useState<string>("35.6728,51.4014");

  // Payment Gateway Redirect State
  const [gatewaySession, setGatewaySession] = useState<GatewaySessionState | null>(null);
  const sepFormRef = useRef<HTMLFormElement>(null);

  const errorRef = useRef<HTMLParagraphElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);
  const submitLock = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  const items = lines.flatMap((line) => {
    const product = productById.get(line.productId);
    return product ? [{ product, quantity: line.quantity }] : [];
  });
  const subtotal = quote.totalToman;
  const couponDiscountToman = (() => {
    const code = appliedCoupon.trim().toUpperCase();
    if (!code || usedCoupons.includes(code)) return 0;
    if (code === "SHIFTER100" || code === "LOYALTY100" || code.startsWith("PRK-PTS-") || code.startsWith("SHF-")) {
      return Math.min(100_000, Math.floor(subtotal / 2));
    }
    if (code === "PARSKALA" || code === "SHIFTER150") {
      return Math.min(150_000, Math.floor(subtotal / 2));
    }
    if (code === "WELCOME10" || code === "SHIFTER10") {
      return Math.min(350_000, Math.floor((subtotal * 10) / 100 / 1000) * 1000);
    }
    return 0;
  })();
  const loyaltyDiscountToman =
    redeemLoyalty && (session?.loyaltyPoints ?? 0) >= 100
      ? Math.min(100_000, Math.floor(subtotal / 2))
      : 0;
  const effectiveShippingCost = shippingCost;
  const grandTotalToman = Math.max(
    0,
    subtotal - couponDiscountToman - loyaltyDiscountToman + effectiveShippingCost + packagingFeeToman,
  );
  const validStock =
    items.length > 0 &&
    items.length === lines.length &&
    items.every(
      ({ product, quantity }) =>
        product.stockStatus === "in_stock" &&
        quantity <= Math.min(999, Math.max(1, product.quantity)),
    ) &&
    quote.allowCheckout;

  // Official Tapin postal geography (province/city codes) for the address form.
  const [geoProvinces, setGeoProvinces] = useState<TapinGeoProvince[]>([]);
  useEffect(() => {
    let cancelled = false;
    void fetchTapinGeo().then((provinces) => {
      if (!cancelled) setGeoProvinces(provinces);
    });
    return () => { cancelled = true; };
  }, []);

  // Backfill official codes for addresses chosen before the geo list loaded.
  useEffect(() => {
    if (geoProvinces.length === 0) return;
    setDelivery((curr) => {
      if (curr.provinceCode != null && curr.cityCode != null) return curr;
      const prov = geoProvinces.find((p) => p.title === curr.province);
      if (!prov) return curr;
      const city = prov.cities.find((c) => c.title === curr.city);
      return {
        ...curr,
        provinceCode: curr.provinceCode ?? prov.code,
        cityCode: curr.cityCode ?? city?.code ?? null,
      };
    });
  }, [geoProvinces, delivery.province, delivery.city]);

  useEffect(() => {
    let cancelled = false;
    setShippingQuoteLoading(true);
    setShippingQuoteError(false);
    const zone = delivery.province.trim() === "تهران" ? "tehran" : "country";
    const params = new URLSearchParams({ subtotal_toman: String(Math.max(0, Math.floor(subtotal))), zone });
    const quoteItems = items.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      priceToman: product.priceToman,
    }));
    // Debounced so typing the address does not hammer the postal quote API.
    const timer = setTimeout(() => {
      void (async () => {
        let adminOptions: CheckoutShippingOption[] = [];
        let freeShippingApplies = false;
        try {
          const response = await fetch(`/api/local/shipping/quote?${params.toString()}`, { cache: "no-store" });
          const payload = await response.json();
          if (response.ok && Array.isArray(payload.availableMethods)) {
            freeShippingApplies = payload.methodId === "shifter_free_shipping_threshold";
            if (Number.isSafeInteger(payload.packagingFeeToman) && payload.packagingFeeToman >= 0) {
              setPackagingFeeToman(payload.packagingFeeToman);
            }
            if (Number.isSafeInteger(payload.freeShippingThresholdToman) && payload.freeShippingThresholdToman > 0) {
              setFreeShippingThresholdToman(payload.freeShippingThresholdToman);
            }
            adminOptions = payload.availableMethods
              .filter((option: unknown): option is Record<string, unknown> => !!option && typeof option === "object")
              .map((option: Record<string, unknown>) => ({
                id: String(option.id ?? ""),
                title: String(option.title ?? ""),
                rateToman: Number(option.rateToman ?? 0),
                chargeToman: Number(option.chargeToman ?? option.rateToman ?? 0),
                description: typeof option.description === "string" ? option.description : undefined,
                zone: typeof option.zone === "string" ? option.zone : undefined,
              }))
              .filter((option: CheckoutShippingOption) => option.id && option.title && Number.isSafeInteger(option.chargeToman) && option.chargeToman >= 0);
          }
        } catch {
          // Admin quote unavailable Tapin may still answer.
        }
        // Live Tapin postal quotes (Pishtaz / Vijeh / Express) for this exact
        // destination and cart weight. Falls back to admin rates on outage.
        let tapinOptions: CheckoutShippingOption[] = [];
        if (quoteItems.length > 0 && delivery.province.trim() && delivery.city.trim()) {
          const tapin = await fetchTapinQuote({
            provinceCode: delivery.provinceCode ?? null,
            cityCode: delivery.cityCode ?? null,
            province: delivery.province,
            city: delivery.city,
            postalCode: delivery.postalCode,
            address: delivery.address,
            recipientName: delivery.recipientName,
            mobile: delivery.phone,
            items: quoteItems,
          });
          if (tapin.source === "tapin") {
            tapinOptions = tapin.methods.map((method) => ({
              id: method.key,
              title: method.title,
              rateToman: freeShippingApplies ? 0 : method.chargeToman,
              chargeToman: freeShippingApplies ? 0 : method.chargeToman,
              description: method.sla,
              zone: undefined,
            }));
          }
        }
        if (cancelled) return;
        const nonPostalAdmin = adminOptions.filter(
          (option) => !["post_standard", "post_special", "free"].includes(option.id),
        );
        const nextOptions = tapinOptions.length > 0 ? [...tapinOptions, ...nonPostalAdmin] : adminOptions;
        if (!nextOptions.length) {
          setShippingOptions([]);
          setShippingQuoteError(true);
          setShippingQuoteLoading(false);
          return;
        }
        setShippingOptions(nextOptions);
        setShippingQuoteLoading(false);
        const selected = nextOptions.find((option: CheckoutShippingOption) => option.id === shippingMethodKey) ?? nextOptions[0];
        setShippingMethodKey(selected.id);
        setShippingMethod(selected.title);
        setShippingCost(selected.chargeToman);
      })();
    }, 500);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, delivery.province, delivery.city, delivery.postalCode, delivery.provinceCode, delivery.cityCode, lines]);

  // Load authenticated user session & saved addresses on mount
  useEffect(() => {
    try {
      const rawUsed = window.localStorage.getItem(USED_COUPONS_STORAGE_KEY);
      if (rawUsed) {
        const parsedUsed = JSON.parse(rawUsed);
        if (Array.isArray(parsedUsed)) {
          setUsedCoupons(parsedUsed.map((c) => String(c).toUpperCase()));
        }
      }
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as AuthenticatedUserSession;
      if (!parsed || typeof parsed.phone !== "string" || parsed.phone.length < 10) {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        return;
      }
      // Repair older sessions that predate the auth metadata instead of
      // discarding them: discarding forced a fresh OTP (and a repeat SMS)
      // every time the customer returned (Author: @mabae / ahura).
      const verifiedAt = Date.parse(parsed.authenticatedAt ?? "");
      if (Number.isFinite(verifiedAt) && Date.now() - verifiedAt > 30 * 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        return;
      }
      const repaired = withAuthSessionMeta(parsed);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(repaired));
      setSession(repaired);
      if (Array.isArray(repaired.usedCoupons)) {
        setUsedCoupons((prev) =>
          Array.from(new Set([...prev, ...repaired.usedCoupons!.map((c) => String(c).toUpperCase())])),
        );
      }
      setOtpPhone(repaired.phone);
      if (Array.isArray(repaired.addresses) && repaired.addresses.length > 0) {
        const defaultAddr = repaired.addresses.find((a) => a.isDefault) ?? repaired.addresses[0];
        applySavedAddress(defaultAddr, repaired);
        setShowNewAddressForm(false);
      } else {
        setDelivery((curr) => ({
          ...curr,
          recipientName: curr.recipientName || repaired.fullName || "",
          phone: curr.phone || repaired.phone || "",
        }));
        setShowNewAddressForm(true);
      }
      void syncUserProfile(repaired.phone);
    } catch {
      // Remain on strict login gate
    }
  }, []);

  async function syncUserProfile(phone: string) {
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "get_profile", phone }),
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.found) {
        const updated: AuthenticatedUserSession = {
          ...(JSON.parse(window.localStorage.getItem(AUTH_STORAGE_KEY) ?? "{}") as Partial<AuthenticatedUserSession>),
          phone: data.phone ?? phone,
          fullName: data.user?.fullName || "کاربر شیفتر یدک",
          loyaltyPoints: data.loyaltyPointsBalance ?? 145,
          addresses: Array.isArray(data.addresses) ? data.addresses : [],
          orders: Array.isArray(data.orders) ? data.orders : [],
        };
        setSession(updated);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
        if (updated.addresses.length > 0 && !selectedAddressId) {
          const def = updated.addresses.find((a) => a.isDefault) ?? updated.addresses[0];
          applySavedAddress(def, updated);
          setShowNewAddressForm(false);
        } else if (updated.addresses.length === 0) {
          setShowNewAddressForm(true);
        }
      }
    } catch {
      // Keep local state
    }
  }

  function applySavedAddress(addr: SavedUserAddress, activeSession?: AuthenticatedUserSession | null) {
    const s = activeSession ?? session;
    setSelectedAddressId(addr.id);
    setDelivery({
      recipientName: addr.recipientName || s?.fullName || "",
      phone: addr.phone || s?.phone || "",
      province: addr.province || "تهران",
      city: addr.city || "تهران",
      postalCode: addr.postalCode || "",
      address: addr.address || addr.addressLine || "",
      provinceCode: addr.provinceCode ?? null,
      cityCode: addr.cityCode ?? null,
      latitude: addr.latitude ?? null,
      longitude: addr.longitude ?? null,
    });
    idempotencyKeyRef.current = null;
    setError("");
  }

  async function requestCheckoutOtp(overridePhone?: string) {
    const rawTarget = overridePhone ?? otpPhone;
    const cleanPhone = toEnglishDigits(rawTarget).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setOtpError(true);
      setOtpStatus("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود");
      return;
    }
    setOtpPhone(cleanPhone);
    setOtpError(false);
    setOtpLoading(true);
    setOtpStatus("در حال ارسال پیامک کد تایید به شماره همراه شما");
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
        const userWelcome = data.userExists && data.userFullName ? ` (${data.userFullName})` : "";
        setOtpStatus(
          `پیامک کد تایید ۴ رقمی از طریق سامانه ملی‌پیامک به شماره ${cleanPhone}${userWelcome} ارسال شد`,
        );
        setTimeout(() => otpInputRef.current?.focus(), 80);
      } else {
        setOtpError(true);
        setOtpStatus(data.message ?? "ارسال کد تایید با خطا مواجه شد");
      }
    } catch {
      setOtpError(true);
      setOtpStatus("خطا در ارتباط با سامانه پیامکی لطفا دوباره تلاش کنید");
    } finally {
      setOtpLoading(false);
    }
  }

  async function verifyCheckoutOtp(overrideCode?: string) {
    const cleanPhone = toEnglishDigits(otpPhone).replace(/[\s-]/g, "");
    const cleanCode = toEnglishDigits(overrideCode ?? otpCode).trim();
    if (cleanCode.length < 4) {
      setOtpError(true);
      setOtpStatus("لطفا کد تایید ۵ رقمی پیامک‌شده را وارد کنید");
      return;
    }
    setOtpError(false);
    setOtpLoading(true);
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "otp_verify", phone: cleanPhone, code: cleanCode }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.verified && data.sessionEstablished) {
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
        if (nextSession.addresses.length > 0) {
          const def = nextSession.addresses.find((a) => a.isDefault) ?? nextSession.addresses[0];
          applySavedAddress(def, nextSession);
          setShowNewAddressForm(false);
          setOtpStatus(`ورود موفق خوش آمدید ${nextSession.fullName}`);
        } else {
          setDelivery((curr) => ({
            ...curr,
            recipientName:
              curr.recipientName ||
              (nextSession.fullName !== "کاربر شیفتر یدک" ? nextSession.fullName : ""),
            phone: nextSession.phone,
          }));
          setShowNewAddressForm(true);
          setOtpStatus(`ورود موفق اکنون نشانی تحویل سفارش را وارد کنید`);
        }
      } else {
        setOtpError(true);
        setOtpStatus(data.verified
          ? "کد تایید شد اما نشست امن ساخته نشد لطفا دوباره وارد شوید"
          : data.message ?? "کد تایید واردشده صحیح نیست");
      }
    } catch {
      setOtpError(true);
      setOtpStatus("خطا در بررسی کد تایید لطفا دوباره تلاش کنید");
    } finally {
      setOtpLoading(false);
    }
  }

  function logoutCheckoutSession() {
    void fetch("/api/local/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
      cache: "no-store",
    });
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    setSession(null);
    setOtpSent(false);
    setOtpCode("");
    setOtpStatus("");
    setSelectedAddressId("");
    setDelivery(emptyDelivery);
  }

  async function saveCurrentAddressToProfile() {
    const phone = toEnglishDigits(session?.phone || delivery.phone).replace(/[\s\-().]/g, "");
    if (!session?.phone) {
      setError("برای ذخیره نشانی ابتدا وارد حساب کاربری خود شوید");
      return;
    }
    if (
      !delivery.recipientName.trim() ||
      !delivery.province.trim() ||
      !delivery.city.trim() ||
      !delivery.address.trim()
    ) {
      setError("لطفا نام گیرنده، استان، شهر و نشانی دقیق پستی را کامل وارد کنید");
      return;
    }
    const cleanPostalToSave = toEnglishDigits(delivery.postalCode).replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(cleanPostalToSave)) {
      setError("کد پستی ۱۰ رقمی الزامی است؛ لطفاً کد پستی ۱۰ رقمی معتبر بدون خط تیره وارد کنید");
      return;
    }
    setSavingAddress(true);
    setSaveAddressNotice("");
    try {
      const res = await fetch("/api/local/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_address",
          phone,
          label: newAddressLabel || "نشانی منتخب",
          recipientName: delivery.recipientName.trim(),
          recipientPhone: toEnglishDigits(delivery.phone || phone).trim(),
          province: delivery.province.trim(),
          city: delivery.city.trim(),
          postalCode: toEnglishDigits(delivery.postalCode).trim(),
          address: delivery.address.trim(),
          isDefault: true,
          provinceCode: delivery.provinceCode ?? null,
          cityCode: delivery.cityCode ?? null,
          latitude: delivery.latitude ?? null,
          longitude: delivery.longitude ?? null,
        }),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.addresses)) {
        const updatedSession: AuthenticatedUserSession = {
          ...(session ?? {}),
          phone,
          fullName: session?.fullName || delivery.recipientName.trim(),
          loyaltyPoints: session?.loyaltyPoints ?? 145,
          addresses: data.addresses,
          orders: session?.orders ?? [],
        };
        setSession(updatedSession);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedSession));
        if (data.addresses[0]?.id) {
          setSelectedAddressId(data.addresses[0].id);
        }
        setShowNewAddressForm(false);
        setSaveAddressNotice("نشانی جدید در حساب کاربری شما ذخیره شد و برای خریدهای بعدی آماده است");
      } else if (res.status === 401) {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
        setSession(null);
        void fetch("/api/local/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
          cache: "no-store",
        });
        setSaveAddressNotice("نشست ورود معتبر نیست لطفا دوباره با کد پیامکی وارد شوید");
      } else {
        setSaveAddressNotice(data.message ?? "نشانی ذخیره نشد لطفا دوباره تلاش کنید");
      }
    } catch {
      setSaveAddressNotice("نشانی ذخیره نشد چون ارتباط با سرور برقرار نشد");
    } finally {
      setSavingAddress(false);
    }
  }

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  function updateDelivery(field: keyof DemoDelivery, value: string) {
    setDelivery((current) => ({ ...current, [field]: value }));
    idempotencyKeyRef.current = null;
    setError("");
  }

  function chooseShipping(method: string, cost: number, key: string) {
    setShippingMethod(method);
    setShippingCost(cost);
    setShippingMethodKey(key);
    idempotencyKeyRef.current = null;
    setError("");
  }

  function choosePayment(method: string, key: string) {
    setPaymentMethod(method);
    setPaymentMethodKey(key);
    idempotencyKeyRef.current = null;
    setError("");
  }

  async function openPaymentGatewayForOrder(
    orderId: string,
    targetGatewayKey: string,
    targetGatewayTitle: string,
    orderNumber = "",
    attemptNum = 1,
    prevTitle?: string,
  ) {
    try {
      const res = await fetch("/api/local/gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "initiate",
          orderId,
          gateway: targetGatewayKey,
          amountToman: grandTotalToman,
          cellNumber: session?.phone || delivery.phone,
        }),
        cache: "no-store",
      });
      const data = await res.json();
      const isBajetPay = targetGatewayKey === "bajetpay";
      const token = typeof data.token === "string" ? data.token : "";
      const redirectCandidate = typeof data.redirectUrl === "string" ? data.redirectUrl : "";
      let bajetRedirectIsValid = false;
      if (isBajetPay && redirectCandidate) {
        try {
          const parsed = new URL(redirectCandidate);
          bajetRedirectIsValid = parsed.protocol === "https:" && [
            "mybajet.ir",
            "pay.bajet.ir",
            "jetpay.mybajet.ir",
            "testjetpay.mybajet.ir",
          ].includes(parsed.hostname);
        } catch {
          bajetRedirectIsValid = false;
        }
      }
      if (!res.ok || data.liveTokenIssued !== true || (isBajetPay ? !bajetRedirectIsValid : !token.trim())) {
        const message = typeof data.message === "string" && data.message.trim()
          ? data.message
          : "درگاه پرداخت در حال حاضر پاسخ معتبر نمی‌دهد. مبلغی پرداخت نشده است.";
        setGatewaySession(null);
        setError(message);
        return;
      }
      const redirectUrl = String(
        data.redirectUrl ??
          (targetGatewayKey === "bajetpay"
            ? `https://mybajet.ir/pay/invoice?token=${token}`
            : `https://sep.shaparak.ir/OnlinePG/SendToken?token=${token}`),
      );
      const liveResp = data.liveGatewayResponse as Record<string, unknown> | null | undefined;
      const liveErrDesc =
        liveResp && typeof liveResp.errorDesc === "string" && liveResp.errorDesc
          ? liveResp.errorDesc
          : liveResp && typeof liveResp.message === "string" && liveResp.message
            ? liveResp.message
            : undefined;

      setGatewaySession({
        stage: "redirecting",
        orderId,
        orderNumber,
        gatewayKey: targetGatewayKey,
        gatewayTitle: targetGatewayTitle,
        terminalId: String(
          data.terminalId ?? (targetGatewayKey === "bajetpay" ? "1783844428NHr9P" : "15550536"),
        ),
        token,
        amountToman: grandTotalToman,
        amountRial: Number(data.amountRial ?? grandTotalToman * 10),
        redirectUrl,
        formAction: String(data.formAction ?? "https://sep.shaparak.ir/OnlinePG/OnlinePG"),
        withPost: Boolean(data.withPost ?? targetGatewayKey !== "bajetpay"),
        liveTokenIssued: Boolean(data.liveTokenIssued),
        liveGatewayMessage: liveErrDesc,
        attemptCount: attemptNum,
        previousGatewayTitle: prevTitle,
      });

      if (data.liveTokenIssued) {
        setTimeout(() => {
          if (targetGatewayKey === "bajetpay") {
            window.location.assign(redirectUrl);
          } else {
            sepFormRef.current?.submit();
          }
        }, 300);
      }
    } catch {
      setGatewaySession(null);
      setError("ارتباط با درگاه برقرار نشد. سفارش پرداخت نشده است، لطفاً دوباره تلاش کنید.");
    }
  }

  async function failoverToBackupGateway() {
    if (!gatewaySession) return;
    const isSaman = gatewaySession.gatewayKey === "saman-swi";
    const nextKey = isSaman ? "bajetpay" : "saman-swi";
    const nextTitle = isSaman
      ? "درگاه اعتباری و اقساطی باجت‌پی (ترمینال 1783844428NHr9P)"
      : "درگاه پرداخت اینترنتی بانک سامان (ترمینال 15550536)";
    setPaymentMethodKey(nextKey);
    setPaymentMethod(nextTitle);
    await openPaymentGatewayForOrder(
      gatewaySession.orderId,
      nextKey,
      nextTitle,
      gatewaySession.orderNumber,
      gatewaySession.attemptCount + 1,
      gatewaySession.gatewayTitle,
    );
  }

  async function retrySameGateway() {
    if (!gatewaySession) return;
    await openPaymentGatewayForOrder(
      gatewaySession.orderId,
      gatewaySession.gatewayKey,
      gatewaySession.gatewayTitle,
      gatewaySession.orderNumber,
      gatewaySession.attemptCount + 1,
    );
  }

  async function placeDemoOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!purchasesEnabled) {
      setError("ثبت سفارش موقتاً غیرفعال است. فروشگاه در حال حاضر امکان پذیرش سفارش جدید ندارد.");
      return;
    }
    if (!session) {
      setError("برای ثبت سفارش ابتدا باید با شماره موبایل و کد تایید وارد شوید");
      return;
    }
    const cleanBuyerEmail = buyerEmail.trim().toLowerCase();
    if (cleanBuyerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanBuyerEmail)) {
      setError("لطفاً نشانی ایمیل را درست وارد کنید");
      return;
    }
    if (shippingQuoteLoading || !shippingOptions.some((option) => option.id === shippingMethodKey)) {
      setError("هزینه و روش ارسال هنوز از سرور دریافت نشده؛ چند لحظه بعد دوباره تلاش کنید");
      return;
    }
    if (!cartHydrated || !ordersHydrated || !validStock || !confirmed || submitLock.current) return;
    if (
      !delivery.recipientName.trim() ||
      !delivery.province.trim() ||
      !delivery.city.trim() ||
      !delivery.address.trim()
    ) {
      setError("لطفا یکی از نشانی‌های ذخیره‌شده را انتخاب کنید یا فرم نشانی تحویل را کامل نمایید");
      return;
    }
    // Any contact number is acceptable (mobile, landline, country code) -
    // mirrors the lenient server-side normalization (Author: @mabae / ahura).
    let phone = toEnglishDigits(delivery.phone || session.phone || "").replace(/[\s\-().]/g, "");
    if (phone.startsWith("+")) phone = phone.slice(1);
    if (phone.startsWith("0098")) phone = "0" + phone.slice(4);
    else if (phone.startsWith("98") && phone.length === 12) phone = "0" + phone.slice(2);
    else if (phone.startsWith("9") && phone.length === 10) phone = "0" + phone;
    if (!/^\d{5,15}$/.test(phone)) {
      setError("شماره تماس گیرنده معتبر نیست؛ لطفاً یک شماره تماس (۵ تا ۱۵ رقم) وارد کنید");
      return;
    }
    const cleanPostal = toEnglishDigits(delivery.postalCode).replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(cleanPostal)) {
      setShowNewAddressForm(true);
      setError("کد پستی ۱۰ رقمی الزامی است؛ لطفاً کد پستی ۱۰ رقمی بدون خط تیره را وارد نمایید");
      return;
    }
    const cleanNationalCode = toEnglishDigits(delivery.nationalCode ?? "").replace(/[\s-]/g, "");
    if (cleanNationalCode && !validateIranNationalCode(cleanNationalCode)) {
      setError("کد ملی واردشده معتبر نیست لطفا کد ملی ۱۰ رقمی معتبر وارد کنید");
      return;
    }
    const cleanAppliedCoupon = appliedCoupon.trim().toUpperCase();
    if (cleanAppliedCoupon && usedCoupons.includes(cleanAppliedCoupon)) {
      setAppliedCoupon("");
      setCouponNotice("این کد تخفیف قبلاً استفاده شده است و هر کد تخفیف فقط یک‌بار قابل استفاده است");
      setError("کد تخفیف انتخاب‌شده قبلاً استفاده شده است و هر کد تخفیف فقط یک‌بار قابل استفاده است");
      return;
    }
    submitLock.current = true;
    setSubmitting(true);
    const normalizedDelivery: DemoDelivery = {
      ...delivery,
      phone,
      nationalCode: cleanNationalCode,
      postalCode: cleanPostal,
    };
    const persistOrderInUserSession = (orderObj: unknown) => {
      try {
        if (!orderObj || typeof orderObj !== "object") return;
        const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
        const existing: AuthenticatedUserSession = raw
          ? (JSON.parse(raw) as AuthenticatedUserSession)
          : session;
        const addrExists = existing.addresses.some(
          (a) => a.address === normalizedDelivery.address && a.city === normalizedDelivery.city,
        );
        const nextAddresses = addrExists
          ? existing.addresses
          : [
              {
                id: `addr-${Date.now()}`,
                label: newAddressLabel || "نشانی ثبت‌شده",
                recipientName: normalizedDelivery.recipientName,
                phone: normalizedDelivery.phone,
                province: normalizedDelivery.province,
                city: normalizedDelivery.city,
                postalCode: normalizedDelivery.postalCode,
                address: normalizedDelivery.address,
                isDefault: existing.addresses.length === 0,
                provinceCode: normalizedDelivery.provinceCode ?? null,
                cityCode: normalizedDelivery.cityCode ?? null,
                latitude: normalizedDelivery.latitude ?? null,
                longitude: normalizedDelivery.longitude ?? null,
              },
              ...existing.addresses,
            ];
        const nextUsedCoupons = cleanAppliedCoupon
          ? Array.from(new Set([...usedCoupons, ...(existing.usedCoupons ?? []), cleanAppliedCoupon]))
          : Array.from(new Set([...usedCoupons, ...(existing.usedCoupons ?? [])]));
        if (cleanAppliedCoupon) {
          setUsedCoupons(nextUsedCoupons);
          setAppliedCoupon("");
          window.localStorage.setItem(USED_COUPONS_STORAGE_KEY, JSON.stringify(nextUsedCoupons));
        }
        const updatedSession: AuthenticatedUserSession = {
          ...existing,
          phone: existing.phone || phone,
          fullName: existing.fullName || normalizedDelivery.recipientName,
          addresses: nextAddresses,
          orders: [orderObj as AuthenticatedUserSession["orders"][number], ...(existing.orders ?? [])],
          usedCoupons: nextUsedCoupons,
        };
        setSession(updatedSession);
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedSession));
      } catch {
        // Ignore storage error
      }
    };

    try {
      idempotencyKeyRef.current ??= crypto.randomUUID();
      const response = await fetch("/api/local/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
          shippingMethodKey,
          paymentMethodKey,
          buyerEmail: cleanBuyerEmail || undefined,
          delivery: normalizedDelivery,
          couponCode: cleanAppliedCoupon || undefined,
          redeemLoyaltyPoints: redeemLoyalty ? 100 : undefined,
          nationalCode: normalizedDelivery.nationalCode || undefined,
          deliveryTime: deliveryTimeSlot || undefined,
          billingMapAddress: billingMapAddress || undefined,
          getmyfactor,
        }),
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | DemoOrderCreateResponse
        | { error?: string; message?: string }
        | null;

      if (response.status === 409 && payload && "error" in payload && payload.error === "coupon_already_used") {
        if (cleanAppliedCoupon) {
          const nextUsed = Array.from(new Set([...usedCoupons, cleanAppliedCoupon]));
          setUsedCoupons(nextUsed);
          window.localStorage.setItem(USED_COUPONS_STORAGE_KEY, JSON.stringify(nextUsed));
        }
        setAppliedCoupon("");
        setCouponNotice("این کد تخفیف قبلاً استفاده شده است و هر کد تخفیف فقط یک‌بار قابل استفاده است");
        setError(payload.message || "این کد تخفیف قبلاً استفاده شده است و هر کد تخفیف فقط یک‌بار قابل استفاده است");
        submitLock.current = false;
        setSubmitting(false);
        idempotencyKeyRef.current = null;
        return;
      }

      let finalOrderId: string;
      if (response.ok && payload && "order" in payload && typeof payload.order?.id === "string") {
        acceptOrder({ ...payload.order, persistenceMode: "local-api" });
        persistOrderInUserSession(payload.order);
        finalOrderId = payload.order.id;
      } else {
        const unauthorized = response.status === 401;
        if (unauthorized) {
          window.localStorage.removeItem(AUTH_STORAGE_KEY);
          setSession(null);
          void fetch("/api/local/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "logout" }),
            cache: "no-store",
          });
        }
        const message = payload && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : unauthorized
            ? "نشست ورود شما معتبر نیست لطفا دوباره با کد پیامکی وارد شوید"
            : "ثبت سفارش انجام نشد لطفا چند لحظه بعد دوباره تلاش کنید";
        setError(message);
        submitLock.current = false;
        setSubmitting(false);
        return;
      }

      submitLock.current = false;
      setSubmitting(false);
      await openPaymentGatewayForOrder(
        finalOrderId,
        paymentMethodKey,
        paymentMethod,
        payload && "order" in payload ? String(payload.order.orderNumber ?? "") : "",
        1,
      );
    } catch {
      submitLock.current = false;
      setSubmitting(false);
      setError("ارتباط با سرویس ثبت سفارش برقرار نشد سفارش شما ثبت نشده لطفا دوباره تلاش کنید");
    }
  }

  // A persisted cart can hydrate before its products are resolved from the live
  // catalog. Do not call that cart empty during the catalog lookup window.
  const cartProductsPending = lines.some(
    (line) => !productById.has(line.productId) && !quote.resolvedAttemptedIds.has(line.productId),
  );

  if (!cartHydrated || !ordersHydrated || cartProductsPending) {
    return (
      <div className="shopping-loading" role="status">
        <span className="shopping-skeleton" />
        در حال بارگذاری صفحه تسویه‌حساب
      </div>
    );
  }

  if (items.length === 0 && !gatewaySession) {
    return (
      <section className="checkout-empty-card shifter-animated-card">
        <span className="cart-empty-icon">
          <Package aria-hidden="true" size={29} />
        </span>
        <h2>سبد خرید شما خالی است</h2>
        <p>ابتدا قطعات مورد نیازتان را از فروشگاه به سبد خرید اضافه کنید</p>
        <div className="checkout-empty-actions">
          <Link className="shopping-primary-button shifter-cool-btn" href="/shop">
            مشاهده فروشگاه <ArrowLeft aria-hidden="true" size={17} />
          </Link>
          <Link className="shopping-secondary-button" href="/cart">
            بازگشت به سبد خرید
          </Link>
        </div>
      </section>
    );
  }

  // ============================================================================
  // LIVE BANK GATEWAY REDIRECT HANDSHAKE
  // ============================================================================
  if (gatewaySession) {
    const isSaman = gatewaySession.gatewayKey === "saman-swi";
    return (
      <section className="shifter-gateway-overlay" aria-live="polite">
        <div className="shifter-gateway-card shifter-animated-card">
          <div className="shifter-gateway-header">
            <div className="shifter-gateway-brand">
              <div className="shifter-strict-auth-logo-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/shiftery-logo.png" alt="شیفتر یدک" />
              </div>
              <div>
                <span className="shifter-gateway-kicker">
                  <Lock size={13} /> انتقال امن به درگاه پرداخت بانکی شاپرک
                </span>
                <h2>{gatewaySession.gatewayTitle}</h2>
              </div>
            </div>
          </div>

          {gatewaySession.previousGatewayTitle ? (
            <div className="shifter-gateway-failover-banner">
              <Sparkles size={16} />
              <span>
                درگاه پرداخت به <b>{gatewaySession.gatewayTitle}</b> تغییر یافت
              </span>
            </div>
          ) : null}

          <div className="shifter-gateway-Body-grid">
            <div className="shifter-gateway-merchant-box">
              <div className="shifter-gateway-row">
                <span>نام فروشگاه</span>
                <strong>فروشگاه اینترنتی شیفتر یدک</strong>
              </div>
              <div className="shifter-gateway-row">
                <span>شماره سفارش</span>
                <strong dir="ltr">{formatPublicOrderNumber(gatewaySession.orderNumber, gatewaySession.orderId)}</strong>
              </div>
              <div className="shifter-gateway-row">
                <span>درگاه انتخابی</span>
                <strong>{gatewaySession.gatewayTitle}</strong>
              </div>
              <div className="shifter-gateway-row highlight">
                <span>مبلغ قابل پرداخت</span>
                <strong>{formatMoney(gatewaySession.amountToman)}</strong>
              </div>
              <div className="shifter-gateway-row">
                <span>معادل ریالی درگاه</span>
                <strong>{formatRial(gatewaySession.amountToman)}</strong>
              </div>
            </div>

            <div className="shifter-gateway-form-box">
              <div className="shifter-strict-status-banner is-ok" role="status">
                <CheckCircle2 size={17} />
                <span>
                  سفارش شما ثبت شد و آماده انتقال به صفحه پرداخت امن بانکی است
                </span>
              </div>

              {isSaman ? (
                <form
                  ref={sepFormRef}
                  id="pg-gateway-redirect-form"
                  action={gatewaySession.formAction || "https://sep.shaparak.ir/OnlinePG/OnlinePG"}
                  method="POST"
                  className="shifter-gateway-actions"
                >
                  <input type="hidden" name="Token" value={gatewaySession.token} />
                  <input type="hidden" name="GetMethod" value="" />
                  <button
                    type="submit"
                    className="shopping-primary-button shifter-cool-btn shifter-gateway-pay-btn"
                  >
                    <ShieldCheck size={18} /> ورود به درگاه پرداخت اینترنتی بانک سامان
                  </button>
                </form>
              ) : (
                <div className="shifter-gateway-actions">
                  <a
                    href={gatewaySession.redirectUrl}
                    className="shopping-primary-button shifter-cool-btn shifter-gateway-pay-btn"
                  >
                    <ShieldCheck size={18} /> ورود به درگاه پرداخت اعتباری باجت‌پی
                  </a>
                </div>
              )}

              <div className="shifter-failover-secondary-row" style={{ marginTop: "12px" }}>
                <button
                  type="button"
                  className="shopping-secondary-button shifter-cool-btn-outline"
                  onClick={() => void failoverToBackupGateway()}
                >
                  <RefreshCw size={16} /> تغییر به{" "}
                  {isSaman ? "درگاه اعتباری باجت‌پی" : "درگاه بانک سامان"}
                </button>

                <button
                  type="button"
                  className="shifter-failover-back-btn"
                  onClick={() => setGatewaySession(null)}
                >
                  بازگشت به صفحه تسویه‌حساب
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ============================================================================
  // STRICT LOGIN GATE: NO GUEST BUY ALLOWED WHEN !session
  // ============================================================================
  if (!session) {
    return (
      <div className="checkout-layout shopping-checkout-layout">
        <div className="checkout-main-column">
          <section
            className="shifter-strict-auth-gate shifter-animated-card"
            aria-labelledby="strict-login-gate-title"
          >
            <div className="shifter-strict-auth-header">
              <div className="shifter-strict-auth-logo-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/shiftery-logo.png" alt="شیفتر یدک" />
              </div>
              <div>
                <span className="shifter-strict-auth-badge">
                  <Lock size={13} /> احراز هویت الزامی خریداران
                </span>
                <h2 id="strict-login-gate-title">ورود با کد پیامکی جهت تکمیل خرید</h2>
                <p>
                  ثبت سفارش در شیفتر یدک تنها با ورود به حساب کاربری انجام می‌شود تا سوابق خرید و
                  نشانی‌های ذخیره‌شده شما به صورت خودکار بارگذاری شوند
                </p>
              </div>
            </div>

            <div className="shifter-strict-auth-steps">
              <div className={`shifter-strict-step ${!otpSent ? "active" : "done"}`}>
                <span>۱</span> تایید شماره موبایل
              </div>
              <div className={`shifter-strict-step ${otpSent ? "active" : ""}`}>
                <span>۲</span> ورود کد پیامکی ۵ رقمی
              </div>
              <div className="shifter-strict-step">
                <span>۳</span> انتخاب نشانی ذخیره‌شده و درگاه
              </div>
            </div>

            <div className="shifter-strict-auth-body">
              <div className="shifter-strict-input-group">
                <label className="checkout-field">
                  <span>شماره موبایل خود را وارد کنید</span>
                  <div className="shifter-strict-phone-row">
                    <input
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      value={otpPhone}
                      onChange={(e) => setOtpPhone(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void requestCheckoutOtp();
                        }
                      }}
                      placeholder="09123456789"
                      className="shifter-strict-phone-input"
                    />
                    <button
                      type="button"
                      className="shopping-primary-button shifter-cool-btn shifter-strict-send-btn"
                      disabled={otpLoading}
                      onClick={() => void requestCheckoutOtp()}
                    >
                      <Smartphone size={17} />{" "}
                      {otpLoading
                        ? "در حال ارسال پیامک"
                        : otpSent
                          ? "ارسال مجدد کد تایید"
                          : "دریافت کد تایید"}
                    </button>
                  </div>
                </label>
              </div>

              {otpSent ? (
                <div className="shifter-strict-verify-box shifter-animated-card">
                  <label className="checkout-field">
                    <span>
                      کد تایید ۴ رقمی ارسال‌شده به <b dir="ltr">{otpPhone}</b>
                    </span>
                    <div className="shifter-strict-phone-row">
                      <input
                        ref={otpInputRef}
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void verifyCheckoutOtp();
                          }
                        }}
                        placeholder="۱۲۳۴"
                        className="shifter-strict-otp-input"
                      />
                      <button
                        type="button"
                        className="shopping-primary-button shifter-cool-btn shifter-strict-verify-btn"
                        disabled={otpLoading}
                        onClick={() => void verifyCheckoutOtp()}
                      >
                        <KeyRound size={17} /> تایید کد و ورود به تسویه‌حساب
                      </button>
                    </div>
                  </label>
                </div>
              ) : null}

              {otpStatus ? (
                <div
                  className={`shifter-strict-status-banner ${otpError ? "is-error" : "is-ok"}`}
                  role="status"
                >
                  {otpError ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
                  <span>{otpStatus}</span>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        {/* Locked Order Summary Preview on the Side */}
        <aside className="checkout-summary-card shifter-animated-card" aria-label="خلاصه سبد خرید">
          <span className="shopping-eyebrow">سبد خرید شما آماده است</span>
          <h2>خلاصه سفارش ({new Intl.NumberFormat("fa-IR").format(items.length)} کالا)</h2>
          <div className="checkout-price-breakdown">
            <div>
              <span>جمع اقلام</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            <div>
              <span>هزینه ارسال</span>
              <strong>پس از ورود و انتخاب نشانی</strong>
            </div>
            <div className="checkout-summary-grand">
              <span>مبلغ اقلام</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
          </div>
          <div className="shifter-locked-checkout-note">
            <Lock size={16} />
            <span>
              خرید مهمان غیرفعال است پس از ورود با کد پیامکی نشانی‌های ذخیره‌شده و درگاه پرداخت
              فعال می‌شوند
            </span>
          </div>
          <Link className="checkout-return-link" href="/cart">
            بازگشت به سبد خرید
          </Link>
        </aside>
      </div>
    );
  }

  // ============================================================================
  // AUTHENTICATED CHECKOUT FLOW (Saved Addresses + Shipping + Payment Gateway)
  // ============================================================================
  return (
    <form className="demo-checkout-form" onSubmit={placeDemoOrder}>
      {error ? (
        <p ref={errorRef} className="checkout-error checkout-top-error" role="alert" tabIndex={-1}>
          {error}
        </p>
      ) : null}

      <div className="checkout-layout shopping-checkout-layout">
        <div className="checkout-main-column">
          {/* Verified Account & Animated Saved Addresses Selector */}
          <section
            className="checkout-section-card shifter-animated-card"
            aria-labelledby="checkout-saved-addresses-title"
          >
            <div className="checkout-section-heading">
              <span className="checkout-section-icon">
                <BookmarkCheck aria-hidden="true" size={20} />
              </span>
              <div>
                <span className="shopping-eyebrow">
                  حساب تاییدشده · {session.phone}
                </span>
                <h2 id="checkout-saved-addresses-title">
                  نشانی‌های ذخیره‌شده {session.fullName}
                </h2>
                <p>
                  یکی از نشانی‌های ذخیره‌شده خود را انتخاب کنید یا نشانی جدید به حسابتان اضافه نمایید
                </p>
              </div>
              <div style={{ marginInlineStart: "auto", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link href="/account" className="shopping-secondary-button shifter-cool-btn-outline" style={{ minHeight: "38px", padding: "6px 12px", fontSize: "12px" }}>
                  <UserCheck size={15} /> پنل کاربری و سوابق خرید
                </Link>
                <button
                  type="button"
                  onClick={logoutCheckoutSession}
                  className="shopping-secondary-button shifter-cool-btn-outline"
                  style={{ minHeight: "38px", padding: "6px 12px", fontSize: "12px" }}
                >
                  <LogOut size={14} /> تغییر حساب
                </button>
              </div>
            </div>

            <label className="checkout-field checkout-field-wide checkout-buyer-email">
              <span>ایمیل برای دریافت جزئیات خرید <small>اختیاری</small></span>
              <input
                type="email"
                autoComplete="email"
                dir="ltr"
                maxLength={254}
                value={buyerEmail}
                onChange={(event) => setBuyerEmail(event.target.value)}
                placeholder="name@example.com"
              />
              <small>بعد از تایید پرداخت، رسید و مشخصات سفارش به این نشانی فرستاده می‌شود</small>
            </label>

            <div className="shifter-saved-addresses-wrap">
              {session.addresses.length > 0 ? (
                <div className="shifter-saved-addresses-grid">
                  {session.addresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          applySavedAddress(addr);
                          setShowNewAddressForm(false);
                        }}
                        className={`shifter-saved-address-card ${isSelected ? "selected" : ""}`}
                      >
                        <div className="shifter-saved-address-top">
                          <span className="shifter-saved-address-label">
                            <MapPin size={14} /> {addr.label || "نشانی منتخب"}
                          </span>
                          {isSelected ? (
                            <span className="shifter-saved-address-badge">
                              <CheckCircle2 size={12} /> انتخاب‌شده
                            </span>
                          ) : null}
                        </div>
                        <strong>
                          {addr.province} {addr.city}
                        </strong>
                        <p>{addr.address}</p>
                        <small>
                          گیرنده: {addr.recipientName} ({addr.phone})
                        </small>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId("");
                      setShowNewAddressForm((prev) => !prev);
                    }}
                    className={`shifter-saved-address-card shifter-saved-address-new ${showNewAddressForm ? "selected" : ""}`}
                  >
                    <Plus size={22} />
                    <strong>
                      {showNewAddressForm ? "بستن فرم نشانی جدید" : "افزودن نشانی جدید به حساب"}
                    </strong>
                    <small>ذخیره خودکار برای خریدهای بعدی</small>
                  </button>
                </div>
              ) : (
                <div className="shifter-strict-status-banner is-ok">
                  <MapPin size={17} />
                  <span>
                    هنوز نشانی ذخیره‌شده‌ای در حساب شما ثبت نشده است نشانی زیر پس از ثبت در حساب شما
                    ذخیره می‌شود
                  </span>
                </div>
              )}

              {saveAddressNotice ? (
                <p className="checkout-auth-status-msg" role="status">
                  {saveAddressNotice}
                </p>
              ) : null}
            </div>

            {/* New / Edit Address Drawer (Only shown when adding new address or editing) */}
            {showNewAddressForm || session.addresses.length === 0 ? (
              <div className="shifter-new-address-form">
                <h3>ثبت و ویرایش نشانی تحویل سفارش</h3>
                <div className="checkout-field-grid">
                  <label className="checkout-field">
                    <span>
                      نام و نام خانوادگی گیرنده <b>*</b>
                    </span>
                    <input
                      autoComplete="name"
                      required
                      maxLength={60}
                      value={delivery.recipientName}
                      onChange={(event) => updateDelivery("recipientName", event.target.value)}
                      placeholder="نام کامل تحویل‌گیرنده"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>
                      شماره موبایل گیرنده <b>*</b>
                    </span>
                    <input
                      autoComplete="tel"
                      inputMode="tel"
                      type="tel"
                      dir="ltr"
                      required
                      maxLength={15}
                      value={delivery.phone}
                      onChange={(event) => updateDelivery("phone", event.target.value)}
                      placeholder="09123456789"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>
                      استان (مطابق پست جمهوری اسلامی ایران) <b>*</b>
                    </span>
                    <select
                      required
                      value={delivery.province || "تهران"}
                      onChange={(event) => {
                        const nextProv = event.target.value;
                        const geoProv = geoProvinces.find((p) => p.title === nextProv);
                        const firstCity = geoProv?.cities?.[0];
                        const fallbackCities = getCitiesForProvince(nextProv);
                        setDelivery((curr) => ({
                          ...curr,
                          province: nextProv,
                          provinceCode: geoProv?.code ?? null,
                          city: firstCity?.title ?? fallbackCities[0] ?? nextProv,
                          cityCode: firstCity?.code ?? null,
                        }));
                      }}
                    >
                      {(geoProvinces.length > 0
                        ? geoProvinces.map((p) => p.title)
                        : IRAN_PROVINCES_AND_CITIES.map((item) => item.province)
                      ).map((provName) => (
                        <option key={provName} value={provName}>
                          {provName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="checkout-field">
                    <span>
                      شهر / شهرستان <b>*</b>
                    </span>
                    <select
                      required
                      value={delivery.city}
                      onChange={(event) => {
                        const nextCity = event.target.value;
                        const geoProv = geoProvinces.find((p) => p.title === delivery.province);
                        const geoCity = geoProv?.cities?.find((c) => c.title === nextCity);
                        setDelivery((curr) => ({ ...curr, city: nextCity, cityCode: geoCity?.code ?? null }));
                      }}
                    >
                      {(() => {
                        const geoProv = geoProvinces.find((p) => p.title === (delivery.province || "تهران"));
                        const cityNames = geoProv && geoProv.cities.length > 0
                          ? geoProv.cities.map((c) => c.title)
                          : getCitiesForProvince(delivery.province || "تهران");
                        return cityNames.map((cityName) => (
                          <option key={cityName} value={cityName}>
                            {cityName}
                          </option>
                        ));
                      })()}
                    </select>
                  </label>
                  <label className="checkout-field">
                    <span>
                      کد ملی ۱۰ رقمی گیرنده <small>بررسی صحت کد ملی</small>
                    </span>
                    <input
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={10}
                      value={delivery.nationalCode ?? ""}
                      onChange={(event) => updateDelivery("nationalCode", event.target.value)}
                      placeholder="0012345678"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>
                      کد پستی ۱۰ رقمی <b>* (الزامی)</b>
                    </span>
                    <input
                      autoComplete="postal-code"
                      inputMode="numeric"
                      dir="ltr"
                      required
                      maxLength={10}
                      value={delivery.postalCode}
                      onChange={(event) => updateDelivery("postalCode", event.target.value)}
                      placeholder="1456789123"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>عنوان نشانی در حساب کاربری</span>
                    <input
                      maxLength={35}
                      value={newAddressLabel}
                      onChange={(event) => setNewAddressLabel(event.target.value)}
                      placeholder="منزل یا تعمیرگاه"
                    />
                  </label>
                  <label className="checkout-field checkout-field-wide">
                    <span>
                      نشانی کامل پستی <b>*</b>
                    </span>
                    <textarea
                      autoComplete="street-address"
                      required
                      maxLength={240}
                      rows={3}
                      value={delivery.address}
                      onChange={(event) => updateDelivery("address", event.target.value)}
                      placeholder="خیابان اصلی کوچه پلاک طبقه و واحد"
                    />
                  </label>
                  <div className="checkout-field checkout-field-wide">
                    <span style={{ display: "block", marginBottom: 6 }}>
                      موقعیت دقیق روی نقشه <small>(اختیاری برای تحویل دقیق‌تر درب منزل)</small>
                    </span>
                    <LocationPicker
                      latitude={delivery.latitude ?? null}
                      longitude={delivery.longitude ?? null}
                      onChange={(lat, lng) =>
                        setDelivery((curr) => ({ ...curr, latitude: lat, longitude: lng }))
                      }
                    />
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", marginTop: "14px" }}>
                  <button
                    type="button"
                    className="shopping-primary-button shifter-cool-btn"
                    disabled={savingAddress}
                    onClick={() => void saveCurrentAddressToProfile()}
                  >
                    <BookmarkCheck size={16} />{" "}
                    {savingAddress ? "در حال ذخیره در حساب کاربری" : "ذخیره در نشانی‌های منتخب من"}
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          {/* Step 2: Shipping Method */}
          <section className="checkout-section-card shifter-animated-card" aria-labelledby="checkout-shipping-title">
            <div className="checkout-section-heading">
              <span className="checkout-section-icon">
                <Truck aria-hidden="true" size={20} />
              </span>
              <div>
                <span className="shopping-eyebrow">گام دوم</span>
                <h2 id="checkout-shipping-title">روش ارسال مرسوله و هزینه بسته‌بندی</h2>
                <p>روش‌ها و هزینه‌ها بر اساس مقصد و تنظیمات فعلی فروشگاه از سرور دریافت می‌شوند</p>
              </div>
            </div>
            <div className="checkout-shipping-options" role="radiogroup" aria-label="روش ارسال">
              {shippingQuoteLoading ? <p className="checkout-shipping-status" role="status">در حال دریافت روش‌ها و هزینه ارسال از سرور</p> : null}
              {shippingQuoteError ? <p className="checkout-shipping-status error" role="alert">روش‌های ارسال بارگیری نشدند. اتصال سرویس حمل و نقل را بررسی و دوباره تلاش کنید</p> : null}
              {!shippingQuoteLoading && !shippingQuoteError && shippingOptions.map((option) => (
                <label className="checkout-shipping-option" data-selected={shippingMethodKey === option.id} key={option.id}>
                  <input
                    type="radio"
                    name="demo-shipping"
                    value={option.id}
                    checked={shippingMethodKey === option.id}
                    onChange={() => chooseShipping(option.title, option.chargeToman, option.id)}
                  />
                  <span className="checkout-option-check" aria-hidden="true"><Check size={14} /></span>
                  <span className="checkout-shipping-copy">
                    <strong>{option.title}</strong>
                    {option.description ? <small>{option.description}</small> : null}
                  </span>
                  <strong className="checkout-option-price">
                    {option.chargeToman === 0
                      ? ((option.description ?? "").includes("در مقصد") ? "کرایه در مقصد" : "رایگان")
                      : formatMoney(option.chargeToman)}
                  </strong>
                </label>
              ))}
            </div>            <div className="shifter-delivery-extras-box">
              <label className="checkout-consent-card" style={{ margin: 0, background: "#ffffff" }}>
                <input
                  type="checkbox"
                  checked={getmyfactor}
                  onChange={(e) => setGetmyfactor(e.target.checked)}
                />
                <span>درخواست صدور و ارسال نسخه چاپی فاکتور رسمی همراه با مرسوله</span>
              </label>
            </div>
          </section>

          {/* Step 3: Dedicated Dispatch Day Choosing Section (Starts from 2 Days Later, No Hour Slot) */}
          <section
            className="checkout-section-card shifter-animated-card"
            aria-labelledby="checkout-delivery-time-title"
          >
            <div className="checkout-section-heading">
              <span className="checkout-section-icon">
                <Calendar aria-hidden="true" size={20} />
              </span>
              <div>
                <span className="shopping-eyebrow">گام سوم</span>
                <h2 id="checkout-delivery-time-title">زمان ارسال مرسوله (از ۲ روز بعد)</h2>
                <p>
                  روز ارسال مرسوله از انبار شیفتر یدک را انتخاب نمایید (شروع نوبت‌های ارسال از ۲ روز بعد از ثبت سفارش)
                </p>
              </div>
            </div>

            <div className="shifter-calendar-picker" role="group" aria-label="انتخاب زمان ارسال مرسوله">
              <div className="shifter-calendar-head">
                <span className="shifter-calendar-title">
                  <Calendar size={16} aria-hidden="true" />
                  <strong>انتخاب روز ارسال مرسوله (از ۲ روز بعد):</strong>
                </span>
                <span className="shifter-calendar-selected-pill">
                  <Clock size={13} aria-hidden="true" />
                  زمان ارسال انتخاب‌شده: {deliveryTimeSlot}
                </span>
              </div>

              <div className="shifter-calendar-days" role="radiogroup" aria-label="روز ارسال مرسوله">
                {dispatchDays.map((d) => {
                  const isDayActive = deliveryTimeSlot === d.id || deliveryTimeSlot.startsWith(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="radio"
                      aria-checked={isDayActive}
                      className={`shifter-calendar-day-card ${isDayActive ? "active" : ""}`}
                      onClick={() => setDeliveryTimeSlot(d.id)}
                    >
                      <small className="shifter-cal-badge">{d.badge}</small>
                      <strong className="shifter-cal-weekday">{d.weekday}</strong>
                      <span className="shifter-cal-date">
                        <b>{d.dayNum}</b> {d.month}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="shifter-delivery-confirm-note">
                <CheckCircle2 size={16} />
                <div>
                  <strong>خلاصه زمان‌بندی ارسال انتخابی شما:</strong>{" "}
                  <span>
                    مرسوله شما از طریق <b>{shippingMethod}</b> در تاریخ{" "}
                    <b>{deliveryTimeSlot}</b> از انبار شیفتر یدک تحویل واحد پستی/باربری خواهد شد
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Step 4: Payment Gateway */}
          <section className="checkout-section-card shifter-animated-card" aria-labelledby="checkout-payment-title">
            <div className="checkout-section-heading">
              <span className="checkout-section-icon">
                <CreditCard aria-hidden="true" size={20} />
              </span>
              <div>
                <span className="shopping-eyebrow">گام چهارم</span>
                <h2 id="checkout-payment-title">انتخاب درگاه پرداخت و کد تخفیف</h2>
                <p>پرداخت امن اینترنتی با تمامی کارت‌های بانکی عضو شبکه شتاب</p>
              </div>
            </div>

            {/* Compact Coupon & Loyalty Redemption Strip */}
            <div className="shifter-compact-coupon-box">
              <div className="shifter-compact-coupon-row">
                <span className="shifter-compact-coupon-label">
                  <Tag size={15} aria-hidden="true" />
                  <span>کد تخفیف:</span>
                </span>
                <input
                  type="text"
                  dir="ltr"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="مثلا SHIFTER100"
                  aria-label="کد تخفیف یا کد باشگاه مشتریان"
                  className="shifter-compact-coupon-input"
                />
                <button
                  type="button"
                  className="shifter-compact-coupon-btn"
                  onClick={() => {
                    const code = couponInput.trim().toUpperCase();
                    if (!code) {
                      setAppliedCoupon("");
                      setCouponNotice("لطفاً کد تخفیف را وارد کنید");
                      return;
                    }
                    if (usedCoupons.includes(code)) {
                      setAppliedCoupon("");
                      setCouponNotice("این کد تخفیف قبلاً استفاده شده است (هر کد تخفیف فقط یک‌بار قابل استفاده است)");
                      return;
                    }
                    void (async () => {
                      try {
                        const res = await fetch("/api/local/auth", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "validate_coupon",
                            code,
                            phone: session?.phone || delivery.phone || "",
                            subtotalToman: subtotal,
                          }),
                          cache: "no-store",
                        });
                        const data = await res.json().catch(() => null);
                        if (res.status === 409 || data?.alreadyUsed) {
                          const nextUsed = Array.from(new Set([...usedCoupons, code]));
                          setUsedCoupons(nextUsed);
                          window.localStorage.setItem(USED_COUPONS_STORAGE_KEY, JSON.stringify(nextUsed));
                          setAppliedCoupon("");
                          setCouponNotice(
                            data?.message ||
                              "این کد تخفیف قبلاً استفاده شده است (هر کد تخفیف فقط یک‌بار قابل استفاده است)",
                          );
                          return;
                        }
                        if (res.ok && data?.valid) {
                          setAppliedCoupon(code);
                          setCouponNotice(data.message || `کد ${code} اعمال شد (فقط یک‌بار قابل استفاده)`);
                          return;
                        }
                      } catch {
                        // Fallback local check if API unreachable
                      }
                      if (
                        code === "SHIFTER100" ||
                        code === "LOYALTY100" ||
                        code === "PARSKALA" ||
                        code === "SHIFTER150" ||
                        code === "WELCOME10" ||
                        code === "SHIFTER10" ||
                        code.startsWith("PRK-PTS-") ||
                        code.startsWith("SHF-")
                      ) {
                        setAppliedCoupon(code);
                        setCouponNotice(`کد ${code} اعمال شد (تک‌بارمصرف · فقط یک‌بار قابل استفاده)`);
                      } else {
                        setAppliedCoupon("");
                        setCouponNotice("کد تخفیف وارد شده معتبر نیست");
                      }
                    })();
                  }}
                >
                  اعمال کد تخفیف
                </button>
              </div>
              {couponNotice ? (
                <small
                  className="shifter-compact-coupon-notice"
                  style={{ color: appliedCoupon ? "#334420" : "#5b6554" }}
                >
                  {couponNotice}
                </small>
              ) : null}
              {(session.loyaltyPoints ?? 0) >= 100 ? (
                <label className="shifter-compact-loyalty-toggle">
                  <input
                    type="checkbox"
                    checked={redeemLoyalty}
                    onChange={(e) => setRedeemLoyalty(e.target.checked)}
                  />
                  <span>
                    کسر ۱۰۰٬۰۰۰ تومان با ۱۰۰ امتیاز باشگاه مشتریان (موجودی:{" "}
                    {new Intl.NumberFormat("fa-IR").format(session.loyaltyPoints)} امتیاز)
                  </span>
                </label>
              ) : null}
            </div>
            <div className="checkout-payment-options" role="radiogroup" aria-label="روش پرداخت">
              <label className="checkout-payment-option" data-selected={paymentMethodKey === "saman-swi"}>
                <input
                  type="radio"
                  name="demo-payment"
                  value="درگاه بانک سامان"
                  checked={paymentMethodKey === "saman-swi"}
                  onChange={() => choosePayment("درگاه بانک سامان", "saman-swi")}
                />
                <span className="checkout-payment-icon">
                  <CreditCard aria-hidden="true" size={19} />
                </span>
                <span>
                  <strong>درگاه پرداخت اینترنتی بانک سامان</strong>
                  <small>پرداخت آنی با کلیه کارت‌های بانکی عضو شبکه شتاب</small>
                </span>
                <span className="checkout-option-check" aria-hidden="true">
                  <Check size={14} />
                </span>
              </label>
              <label className="checkout-payment-option" data-selected={paymentMethodKey === "bajetpay"}>
                <input
                  type="radio"
                  name="demo-payment"
                  value="پرداخت اقساطی باجت‌پی"
                  checked={paymentMethodKey === "bajetpay"}
                  onChange={() => choosePayment("پرداخت اقساطی باجت‌پی", "bajetpay")}
                />
                <span className="checkout-payment-icon">
                  <CreditCard aria-hidden="true" size={19} />
                </span>
                <span>
                  <strong>درگاه پرداخت اعتباری و اقساطی باجت‌پی</strong>
                  <small>ویژه دارندگان اعتبار خرید اقساطی باجت</small>
                </span>
                <span className="checkout-option-check" aria-hidden="true">
                  <Check size={14} />
                </span>
              </label>
            </div>
          </section>

          {/* Step 4: Order Items Review */}
          <section className="checkout-section-card shifter-animated-card" aria-labelledby="checkout-items-title">
            <div className="checkout-section-heading">
              <span className="checkout-section-icon">
                <Package aria-hidden="true" size={20} />
              </span>
              <div>
                <span className="shopping-eyebrow">مرور سبد</span>
                <h2 id="checkout-items-title">اقلام سفارش شما</h2>
                <p>{new Intl.NumberFormat("fa-IR").format(items.length)} ردیف کالا آماده ارسال</p>
              </div>
              <Link className="checkout-edit-link" href="/cart">
                ویرایش سبد خرید
              </Link>
            </div>
            <ul className="checkout-item-list">
              {items.map(({ product, quantity }) => (
                <li className="checkout-item-row" key={product.id}>
                  <ProductArt
                    sku={product.sku}
                    category={product.category}
                    imageUrl={product.imageUrl}
                    className="cart-product-art"
                  />
                  <span className="checkout-item-copy">
                    <strong>{product.name}</strong>
                    <small>
                      {product.category} | تعداد{" "}
                      {new Intl.NumberFormat("fa-IR").format(quantity)} عدد
                    </small>
                  </span>
                  <strong className="checkout-item-total">
                    {formatMoney(quote.lineTotalToman(product.id, quantity))}
                  </strong>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sticky Summary Aside */}
        <aside className="checkout-summary-card shifter-animated-card" aria-labelledby="checkout-summary-title">
          <span className="shopping-eyebrow">فاکتور نهایی</span>
          <h2 id="checkout-summary-title">خلاصه صورت‌حساب</h2>
          <div className="checkout-price-breakdown">
            <div>
              <span>جمع اقلام</span>
              <strong>{formatMoney(subtotal)}</strong>
            </div>
            {couponDiscountToman > 0 ? (
              <div style={{ color: "#334420" }}>
                <span>کد تخفیف ({appliedCoupon})</span>
                <strong>{formatMoney(couponDiscountToman)}-</strong>
              </div>
            ) : null}
            {loyaltyDiscountToman > 0 ? (
              <div style={{ color: "#334420" }}>
                <span>تخفیف باشگاه مشتریان</span>
                <strong>{formatMoney(loyaltyDiscountToman)}-</strong>
              </div>
            ) : null}
            <div>
              <span>هزینه ارسال</span>
              <strong>
                {effectiveShippingCost === 0
                  ? ((shippingOptions.find((option) => option.id === shippingMethodKey)?.description ?? "").includes("در مقصد")
                    ? "کرایه در مقصد"
                    : `رایگان (خرید بالای ${new Intl.NumberFormat("fa-IR").format(freeShippingThresholdToman)} تومان)`)
                  : formatMoney(effectiveShippingCost)}
              </strong>
            </div>
            <div>
              <span>هزینه بسته‌بندی</span>
              <strong>{formatMoney(packagingFeeToman)}</strong>
            </div>
            <div className="checkout-summary-grand">
              <span>مبلغ قابل پرداخت</span>
              <strong>{formatMoney(grandTotalToman)}</strong>
            </div>
          </div>
          <div className="checkout-summary-choice">
            <span>گیرنده تاییدشده</span>
            <strong>{delivery.recipientName || session.fullName}</strong>
          </div>
          <div className="checkout-summary-choice">
            <span>نشانی مقصد</span>
            <strong>{delivery.city ? `${delivery.province} ${delivery.city}` : "انتخاب نشده"}</strong>
          </div>
          <div className="checkout-summary-choice">
            <span>درگاه انتخابی</span>
            <strong>{paymentMethod}</strong>
          </div>
          {quote.message ? (
            <p
              className={"cart-quote-note" + (quote.status === "rejected" ? " is-error" : "")}
              role={quote.status === "rejected" ? "alert" : "status"}
              aria-live="polite"
            >
              {quote.message}
            </p>
          ) : null}
          {!validStock ? (
            <p className="checkout-error" role="alert">
              موجودی یکی از اقلام سبد تغییر کرده است لطفا سبد خرید را بررسی کنید
            </p>
          ) : null}
          {!purchasesEnabled ? (
            <p className="checkout-error" role="alert">
              ثبت سفارش موقتاً غیرفعال است. فروشگاه در حال حاضر امکان پذیرش سفارش جدید ندارد.
            </p>
          ) : null}
          <label className="checkout-consent-card">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setError("");
              }}
            />
            <span>
              <Check aria-hidden="true" size={14} /> قوانین و شرایط خرید از فروشگاه شیفتر یدک را می‌پذیرم
            </span>
          </label>
          <button
            className="shopping-primary-button checkout-submit shifter-cool-btn"
            type="submit"
            disabled={!confirmed || !validStock || submitting || !purchasesEnabled}
          >
            <CircleCheck aria-hidden="true" size={18} />{" "}
            {submitting
              ? "در حال انتقال به درگاه بانکی"
              : !purchasesEnabled
                ? "ثبت سفارش موقتاً غیرفعال است"
                : "اتصال به درگاه پرداخت و تکمیل خرید"}
          </button>
          <Link className="checkout-return-link" href="/cart">
            بازگشت به سبد خرید
          </Link>
          <div className="checkout-secure-note">
            <ShieldCheck aria-hidden="true" size={15} />
            <span>ضمانت اصالت قطعه و پرداخت امن از طریق شبکه الکترونیکی پرداخت کارت (شاپرک)</span>
          </div>
        </aside>
      </div>
    </form>
  );
}
