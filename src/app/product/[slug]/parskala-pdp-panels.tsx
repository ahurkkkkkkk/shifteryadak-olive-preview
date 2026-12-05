// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  Heart,
  Layers,
  LineChart,
  Percent,
  Ruler,
  ShieldAlert,
  ShoppingCart,
  Store,
} from "lucide-react";
import { useDemoCart } from "../../cart/cart-context";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

interface GroupedAttrRow {
  label: string;
  formattedValues: string[];
  booleanIcon: string | null;
}

interface GroupedAttrSection {
  groupTitle: string;
  rows: GroupedAttrRow[];
}

interface SizeGuideSection {
  title: string;
  contentHtml: string;
  tableHtml: string;
}

interface PricePoint {
  date_jalali: string;
  price_toman: number;
}

interface ResellerVendor {
  product_id: number;
  vendor_id: number;
  store_name: string;
  price_toman: number;
  stills_type: string;
  stills_count: number;
  supply_rate: number;
  commitment_send_rate: number;
  no_reference_rate: number;
  warranty_label: string;
}

interface LotDiscountTier {
  minQty: number;
  discountPercent: number;
  unitPriceAfterToman: number;
  totalSavedToman: number;
}

interface ProductQuestionItem {
  comment_id: number;
  product_id: string;
  parent_id: number;
  author_name: string;
  author_email: string;
  content: string;
  approved: boolean;
  created_at: string;
}

export default function ParskalaPdpPanels({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const { add, wishlist, toggleWishlist, compareIds, toggleCompare } = useDemoCart();
  const [groupedSections, setGroupedSections] = useState<GroupedAttrSection[]>([]);
  const [badges, setBadges] = useState<{
    grantyLabel?: string;
    orginalLabel?: string;
    hamtaWarning?: string;
    fackeReasons?: string[];
  } | null>(null);
  const [sizeGuideSections, setSizeGuideSections] = useState<SizeGuideSection[]>([]);
  const [activeSgTab, setActiveSgTab] = useState(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [priceHistory, setPriceHistory] = useState<PricePoint[]>([]);
  const [vendors, setVendors] = useState<ResellerVendor[]>([]);
  const [lotTiers, setLotTiers] = useState<LotDiscountTier[]>([]);
  const [mobile, setMobile] = useState("");
  const [newsletterMsg, setNewsletterMsg] = useState("");
  const [actionNotice, setActionNotice] = useState("");

  // 1:1 Feedback-single-product.php state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [fbName, setFbName] = useState(false);
  const [fbThumb, setFbThumb] = useState(false);
  const [fbDup, setFbDup] = useState(false);
  const [fbDes, setFbDes] = useState(false);
  const [fbContent, setFbContent] = useState("");

  // 1:1 better-single-product.php state
  const [showBetterPriceModal, setShowBetterPriceModal] = useState(false);
  const [bpPrice, setBpPrice] = useState("");
  const [bpIsOnline, setBpIsOnline] = useState(true);
  const [bpShopName, setBpShopName] = useState("");
  const [bpShopCity, setBpShopCity] = useState("تهران");
  const [bpUrl, setBpUrl] = useState("");

  // 1:1 faq-single-product.php state
  const [questions, setQuestions] = useState<ProductQuestionItem[]>([]);
  const [qaAuthor, setQaAuthor] = useState("");
  const [qaContent, setQaContent] = useState("");
  const [qaReplyParent, setQaReplyParent] = useState<number | null>(null);

  const isWishlisted = wishlist.includes(productId);
  const isCompared = compareIds.includes(productId);

  useEffect(() => {
    async function loadSubsystems() {
      try {
        const [attrRes, sgRes, chartRes, resellerRes, qaRes] = await Promise.all([
          fetch(`${API_BASE}/api/v1/parskala/group-attributes/${encodeURIComponent(productId)}`),
          fetch(`${API_BASE}/api/v1/parskala/size-guide/${encodeURIComponent(productId)}`),
          fetch(`${API_BASE}/api/v1/parskala/price-chart/${encodeURIComponent(productId)}`),
          fetch(`${API_BASE}/api/v1/parskala/resellers/${encodeURIComponent(productId)}`),
          fetch(`${API_BASE}/api/v1/parskala/questions/${encodeURIComponent(productId)}`),
        ]);
        if (attrRes.ok) {
          const attrData = await attrRes.json();
          if (Array.isArray(attrData?.groupedAttributes)) {
            setGroupedSections(attrData.groupedAttributes);
          }
          if (attrData?.badges) {
            setBadges(attrData.badges);
          }
        }
        if (sgRes.ok) {
          const sgData = await sgRes.json();
          if (Array.isArray(sgData?.sections)) {
            setSizeGuideSections(sgData.sections);
          }
        }
        if (chartRes.ok) {
          const chartData = await chartRes.json();
          if (Array.isArray(chartData?.history)) {
            setPriceHistory(chartData.history);
          }
        }
        if (resellerRes.ok) {
          const resData = await resellerRes.json();
          if (Array.isArray(resData?.vendors)) {
            setVendors(resData.vendors);
          }
          if (Array.isArray(resData?.lotDiscountTiers)) {
            setLotTiers(resData.lotDiscountTiers);
          }
        }
        if (qaRes.ok) {
          const qaData = await qaRes.json();
          if (Array.isArray(qaData?.items)) {
            setQuestions(qaData.items);
          }
        }
      } catch {
        // Fallback if offline
      }
    }
    void loadSubsystems();
  }, [productId]);

  async function submitProductFeedback(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          product_title: productName,
          product_name: fbName,
          product_thumb: fbThumb,
          product_checked: fbDup,
          product_des: fbDes,
          content: fbContent,
        }),
      });
      const data = await res.json();
      setActionNotice(data?.message || "گزارش مشخصات کالا ثبت شد");
      setShowFeedbackModal(false);
      setFbContent("");
    } catch {
      setActionNotice("خطا در ثبت گزارش مشخصات کالا");
    }
  }

  async function submitBetterPrice(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/better-price`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          product_title: productName,
          shop_price: bpPrice,
          is_internet_shop: bpIsOnline,
          shop_name: bpShopName,
          shop_city: bpShopCity,
          website_url: bpUrl,
        }),
      });
      const data = await res.json();
      setActionNotice(data?.message || "گزارش قیمت مناسب‌تر ثبت شد");
      setShowBetterPriceModal(false);
      setBpPrice("");
    } catch {
      setActionNotice("خطا در ثبت گزارش قیمت مناسب‌تر");
    }
  }

  async function submitQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!qaContent.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          parent_id: qaReplyParent || 0,
          author_name: qaAuthor || "کاربر شیفتر یدک",
          content: qaContent,
        }),
      });
      const data = await res.json();
      if (data?.item) {
        setQuestions((prev) => [...prev, data.item]);
      }
      setQaContent("");
      setQaReplyParent(null);
      setActionNotice(data?.message || "پرسش شما ثبت شد");
    } catch {
      setActionNotice("خطا در ثبت پرسش");
    }
  }

  async function subscribeNewsletter(e: React.FormEvent) {
    e.preventDefault();
    setNewsletterMsg("در حال ثبت شماره موبایل در خبرنامه پیامکی");
    try {
      const res = await fetch(`${API_BASE}/api/v1/parskala/newsletter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile }),
      });
      const data = await res.json();
      setNewsletterMsg(data?.message || "شماره موبایل شما ثبت شد");
    } catch {
      setNewsletterMsg("خطا در ارتباط با سرویس خبرنامه پیامکی");
    }
  }

  return (
    <div style={{ marginTop: "2rem", display: "grid", gap: "1.5rem" }}>
      {badges && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.25rem",
            borderRadius: "18px",
            background: "linear-gradient(135deg, #f8fafc 0%, #ebf1df 100%)",
            border: "1px solid #ebf1df",
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", alignItems: "center" }}>
            <span className="stock-pill" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={15} /> {badges.grantyLabel || "گارانتی اصالت و سلامت فیزیکی کالا"}
            </span>
            <span className="sku-pill" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldAlert size={15} /> {badges.orginalLabel || "ضمانت اصل بودن کالا در شیفتر یدک"}
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
            <button
              type="button"
              className={
                isWishlisted
                  ? "shopping-primary-button shifter-cool-btn"
                  : "shopping-secondary-button shifter-cool-btn-outline"
              }
              style={{ minHeight: "38px", paddingInline: "12px", fontSize: "12.5px" }}
              onClick={() => {
                toggleWishlist(productId);
                setActionNotice(
                  isWishlisted
                    ? "از لیست علاقه‌مندی‌ها حذف شد"
                    : "به لیست علاقه‌مندی‌های حساب کاربری اضافه شد",
                );
              }}
            >
              <Heart size={15} /> {isWishlisted ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
            </button>
            <button
              type="button"
              className={
                isCompared
                  ? "shopping-primary-button shifter-cool-btn"
                  : "shopping-secondary-button shifter-cool-btn-outline"
              }
              style={{ minHeight: "38px", paddingInline: "12px", fontSize: "12.5px" }}
              onClick={() => {
                toggleCompare(productId);
                setActionNotice(
                  isCompared ? "از جدول مقایسه حذف شد" : "به جدول مقایسه قطعات اضافه شد",
                );
              }}
            >
              <ArrowLeftRight size={15} /> {isCompared ? "در جدول مقایسه" : "مقایسه قطعه"}
            </button>
            {isCompared ? (
              <Link
                href="/compare"
                className="shopping-secondary-button"
                style={{ minHeight: "38px", paddingInline: "12px", fontSize: "12.5px" }}
              >
                مشاهده جدول مقایسه ({new Intl.NumberFormat("fa-IR").format(compareIds.length)})
              </Link>
            ) : null}
            {sizeGuideSections.length > 0 && (
              <button
                type="button"
                className="shopping-secondary-button shifter-cool-btn-outline"
                onClick={() => setShowSizeGuide((prev) => !prev)}
              >
                <Ruler size={16} />{" "}
                {showSizeGuide ? "بستن جدول راهنمای سایز" : "مشاهده راهنمای سایز و ابعاد"}
              </button>
            )}
            <button
              type="button"
              className="shopping-secondary-button shifter-cool-btn-outline"
              style={{ minHeight: "38px", paddingInline: "12px", fontSize: "12.5px" }}
              onClick={() => setShowBetterPriceModal((prev) => !prev)}
            >
              آیا قیمت مناسب‌تری سراغ دارید؟
            </button>
            <button
              type="button"
              className="shopping-secondary-button shifter-cool-btn-outline"
              style={{ minHeight: "38px", paddingInline: "12px", fontSize: "12.5px" }}
              onClick={() => setShowFeedbackModal((prev) => !prev)}
            >
              گزارش مشخصات نادرست کالا
            </button>
          </div>
          {actionNotice ? (
            <div style={{ width: "100%", fontSize: "12.5px", color: "#334420", fontWeight: 700 }}>
              {actionNotice}
            </div>
          ) : null}
        </section>
      )}

      {/* 1:1 `better-single-product.php` Modal */}
      {showBetterPriceModal && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.4rem",
            borderRadius: "18px",
            background: "#ffffff",
            border: "1px solid #749438",
          }}
        >
          <h3 style={{ margin: "0 0 0.75rem", fontSize: "1.05rem", fontWeight: 800, color: "#1d2518" }}>
            گزارش قیمت مناسب‌تر برای ({productName})
          </h3>
          <form onSubmit={(e) => void submitBetterPrice(e)} style={{ display: "grid", gap: "0.75rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
              <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
                <span>این کالا را با چه قیمتی دیده‌اید؟ (تومان)</span>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={bpPrice}
                  onChange={(e) => setBpPrice(e.target.value)}
                  placeholder="420000"
                  style={{ minHeight: 38, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
                />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
                <span>نام فروشگاه یا وبسایت</span>
                <input
                  type="text"
                  value={bpShopName}
                  onChange={(e) => setBpShopName(e.target.value)}
                  placeholder="نام فروشگاه"
                  style={{ minHeight: 38, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
                />
              </label>
              {bpIsOnline ? (
                <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
                  <span>آدرس اینترنتی فروشگاه</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={bpUrl}
                    onChange={(e) => setBpUrl(e.target.value)}
                    placeholder="https://example.com/product"
                    style={{ minHeight: 38, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
                  />
                </label>
              ) : (
                <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
                  <span>استان فروشگاه حضوری</span>
                  <input
                    type="text"
                    value={bpShopCity}
                    onChange={(e) => setBpShopCity(e.target.value)}
                    style={{ minHeight: 38, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
                  />
                </label>
              )}
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={bpIsOnline}
                onChange={(e) => setBpIsOnline(e.target.checked)}
              />
              در فروشگاه اینترنتی دیده‌ام
            </label>
            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button type="submit" className="shopping-primary-button shifter-cool-btn" style={{ minHeight: 38 }}>
                ثبت گزارش قیمت
              </button>
              <button
                type="button"
                className="shopping-secondary-button"
                style={{ minHeight: 38 }}
                onClick={() => setShowBetterPriceModal(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 1:1 `Feedback-single-product.php` Modal */}
      {showFeedbackModal && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.4rem",
            borderRadius: "18px",
            background: "#ffffff",
            border: "1px solid #fca5a5",
          }}
        >
          <h3 style={{ margin: "0 0 0.75rem", fontSize: "1.05rem", fontWeight: 800, color: "#1d2518" }}>
            فرم گزارش مشخصات نادرست کالا ({productName})
          </h3>
          <form onSubmit={(e) => void submitProductFeedback(e)} style={{ display: "grid", gap: "0.65rem" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={fbName} onChange={(e) => setFbName(e.target.checked)} />
              عنوان کالا نادرست است
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={fbThumb} onChange={(e) => setFbThumb(e.target.checked)} />
              تصاویر کالا نامرتبط یا غیر واقعی است
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={fbDup} onChange={(e) => setFbDup(e.target.checked)} />
              کالا تکراری است
            </label>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={fbDes} onChange={(e) => setFbDes(e.target.checked)} />
              توضیحات فنی کالا نادرست است
            </label>
            <textarea
              rows={3}
              value={fbContent}
              onChange={(e) => setFbContent(e.target.value)}
              placeholder="توضیحات تکمیلی درباره مغایرت مشخصات فنی قطعه"
              style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
            />
            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button type="submit" className="shopping-primary-button shifter-cool-btn" style={{ minHeight: 38 }}>
                ارسال گزارش مشخصات
              </button>
              <button
                type="button"
                className="shopping-secondary-button"
                style={{ minHeight: 38 }}
                onClick={() => setShowFeedbackModal(false)}
              >
                انصراف
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Multi-Vendor Offers (`Dokan_SPMV_Products.php` 1:1) */}
      {vendors.length > 0 && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.5rem",
            borderRadius: "20px",
            background: "#ffffff",
            border: "1px solid #ebf1df",
          }}
        >
          <h2
            style={{
              fontSize: "1.15rem",
              fontWeight: 800,
              color: "#1d2518",
              marginBottom: "1rem",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Store size={18} color="#465a28" /> تامین‌کنندگان و فروشندگان این قطعه (سایر فروشندگان پارس‌کالا)
          </h2>
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {vendors.map((v) => (
              <div
                key={`${v.vendor_id}-${v.product_id}`}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  padding: "0.9rem 1.1rem",
                  borderRadius: "14px",
                  background: "#f8fbff",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "14px", color: "#1d2518" }}>
                    {v.store_name}
                  </strong>
                  <span style={{ fontSize: "12px", color: "#5b6554" }}>
                    عملکرد تامین‌کننده: رضایت {new Intl.NumberFormat("fa-IR").format(v.stills_count)}٪ |
                    تامین به موقع {new Intl.NumberFormat("fa-IR").format(v.supply_rate)}٪ |{" "}
                    {v.warranty_label}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <strong style={{ color: "#0047ff", fontSize: "15px" }}>
                    {new Intl.NumberFormat("fa-IR").format(v.price_toman)} تومان
                  </strong>
                  <button
                    type="button"
                    className="shopping-primary-button shifter-cool-btn"
                    style={{ minHeight: "38px", paddingInline: "14px", fontSize: "12.5px" }}
                    onClick={() => {
                      add(productId, 999);
                      setActionNotice(`قطعه از تامین‌کننده ${v.store_name} به سبد خرید اضافه شد`);
                    }}
                  >
                    <ShoppingCart size={14} /> افزودن به سبد
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showSizeGuide && sizeGuideSections.length > 0 && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.5rem",
            borderRadius: "20px",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
          }}
        >
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
            {sizeGuideSections.map((sec, idx) => (
              <button
                key={sec.title}
                type="button"
                onClick={() => setActiveSgTab(idx)}
                className={activeSgTab === idx ? "shopping-primary-button shifter-cool-btn" : "shopping-secondary-button"}
                style={{ minHeight: 38, padding: "0.4rem 0.9rem" }}
              >
                {sec.title}
              </button>
            ))}
          </div>
          <p style={{ color: "#334155", marginBottom: "0.85rem" }}>
            {sizeGuideSections[activeSgTab]?.contentHtml}
          </p>
          <div
            style={{ overflowX: "auto" }}
            dangerouslySetInnerHTML={{
              __html: sizeGuideSections[activeSgTab]?.tableHtml || "",
            }}
          />
        </section>
      )}

      {groupedSections.length > 0 && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.5rem",
            borderRadius: "20px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#1d2518", marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
            <Layers size={18} color="#465a28" /> جدول مشخصات فنی گروه‌بندی‌شده ({productName})
          </h2>
          <div style={{ display: "grid", gap: "1.2rem" }}>
            {groupedSections.map((group) => (
              <div key={group.groupTitle} style={{ border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden" }}>
                <div style={{ background: "#f1f5f9", padding: "0.65rem 1rem", fontWeight: 800, color: "#1e293b" }}>
                  {group.groupTitle}
                </div>
                <div style={{ display: "grid" }}>
                  {group.rows.map((row) => (
                    <div
                      key={row.label}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(115px, 210px) minmax(0, 1fr)",
                        gap: "0.75rem",
                        padding: "0.7rem 1rem",
                        borderTop: "1px solid #f1f5f9",
                        alignItems: "center",
                      }}
                    >
                      <span style={{ color: "#5b6554", fontWeight: 600 }}>{row.label}</span>
                      <span style={{ color: "#1d2518", fontWeight: 700 }}>
                        {row.booleanIcon === "true"
                          ? "بله (مورد تایید)"
                          : row.booleanIcon === "false"
                            ? "خیر"
                            : row.formattedValues.join(" | ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {priceHistory.length > 0 && (
        <section
          className="shifter-animated-card"
          style={{
            padding: "1.5rem",
            borderRadius: "20px",
            background: "#ffffff",
            border: "1px solid #e2e8f0",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#1d2518", marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
            <LineChart size={18} color="#465a28" /> نمودار تغییرات قیمت در تاریخ شمسی
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.75rem" }}>
            {priceHistory.map((pt) => (
              <div
                key={pt.date_jalali}
                style={{
                  padding: "0.75rem",
                  borderRadius: 12,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  textAlign: "center",
                }}
              >
                <span style={{ display: "block", fontSize: 12, color: "#5b6554" }}>{pt.date_jalali}</span>
                <strong style={{ fontSize: 14, color: "#334420" }}>
                  {new Intl.NumberFormat("fa-IR").format(pt.price_toman)} تومان
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 1:1 `faq-single-product.php` Product Q&A Section */}
      <section
        className="shifter-animated-card"
        style={{
          padding: "1.5rem",
          borderRadius: "20px",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
        }}
      >
        <h2 style={{ fontSize: "1.15rem", fontWeight: 800, color: "#1d2518", marginBottom: "1rem" }}>
          پرسش و پاسخ فنی درباره این قطعه ({new Intl.NumberFormat("fa-IR").format(questions.length)})
        </h2>
        <div style={{ display: "grid", gap: "0.75rem", marginBottom: "1.2rem" }}>
          {questions.map((q) => (
            <div
              key={q.comment_id}
              style={{
                padding: "0.9rem 1rem",
                borderRadius: 14,
                background: q.parent_id > 0 ? "#ebf1df" : "#f8fafc",
                border: "1px solid #e2e8f0",
                marginRight: q.parent_id > 0 ? "1.5rem" : 0,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <strong style={{ fontSize: 13.5, color: "#1d2518" }}>
                  {q.author_name} {q.parent_id > 0 ? "(پاسخ)" : "(پرسش)"}
                </strong>
                <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "#5b6554" }}>{q.created_at}</span>
                  {q.parent_id === 0 && (
                    <button
                      type="button"
                      className="shopping-secondary-button"
                      style={{ minHeight: 28, paddingInline: 8, fontSize: 11.5 }}
                      onClick={() => setQaReplyParent(q.comment_id)}
                    >
                      ثبت پاسخ به این پرسش
                    </button>
                  )}
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: "#334155" }}>{q.content}</p>
            </div>
          ))}
        </div>
        <form onSubmit={(e) => void submitQuestion(e)} style={{ display: "grid", gap: "0.65rem" }}>
          {qaReplyParent ? (
            <div style={{ fontSize: 12.5, color: "#334420", fontWeight: 700 }}>
              در حال پاسخ به پرسش شماره {new Intl.NumberFormat("fa-IR").format(qaReplyParent)}{" "}
              <button
                type="button"
                onClick={() => setQaReplyParent(null)}
                style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer" }}
              >
                (لغو پاسخ)
              </button>
            </div>
          ) : null}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.6rem" }}>
            <input
              type="text"
              value={qaAuthor}
              onChange={(e) => setQaAuthor(e.target.value)}
              placeholder="نام شما"
              style={{ minHeight: 40, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
            />
            <input
              type="text"
              value={qaContent}
              onChange={(e) => setQaContent(e.target.value)}
              placeholder="پرسش فنی یا نظر خود درباره این قطعه را بنویسید"
              style={{ minHeight: 40, padding: "0 10px", borderRadius: 10, border: "1px solid #cbd5e1" }}
            />
            <button type="submit" className="shopping-primary-button shifter-cool-btn" style={{ minHeight: 40 }}>
              ثبت پرسش
            </button>
          </div>
        </form>
      </section>

      <section
        className="shifter-animated-card"
        style={{
          padding: "1.35rem",
          borderRadius: "20px",
          background: "#1d2518",
          color: "#f8fafc",
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
            <Bell size={17} color="#60a5fa" /> خبرنامه پیامکی تغییر قیمت و موجودی قطعه
          </h3>
          <p style={{ margin: "0.3rem 0 0", fontSize: "0.85rem", color: "#cbd5e1" }}>
            با ثبت شماره موبایل به محض کاهش قیمت یا شارژ مجدد انبار پیامک دریافت کنید
          </p>
        </div>
        <form onSubmit={(e) => void subscribeNewsletter(e)} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="tel"
            dir="ltr"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="09120000000"
            style={{
              minHeight: 42,
              padding: "0 12px",
              borderRadius: 10,
              border: "1px solid #334155",
              background: "#1e293b",
              color: "#fff",
            }}
          />
          <button type="submit" className="shopping-primary-button shifter-cool-btn" style={{ minHeight: 42 }}>
            ثبت شماره موبایل
          </button>
        </form>
        {newsletterMsg && (
          <div style={{ width: "100%", fontSize: "0.85rem", color: "#749438" }}>{newsletterMsg}</div>
        )}
      </section>
    </div>
  );
}
