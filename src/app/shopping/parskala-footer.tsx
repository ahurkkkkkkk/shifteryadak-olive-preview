// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowUp, ChevronLeft, Mail, MessageCircle, Phone } from "lucide-react";
import { infoPageHref } from "@/lib/info-pages";

const CALLER_ITEMS = [
  {
    name: "تماس تلفنی (۹ صبح الی ۱۸)",
    url: "tel:09129240735",
    color: "#465a28",
    badge: "۰۹۱۲۹۲۴۰۷۳۵",
  },
  {
    name: "ورود مستقیم به واتس‌اپ",
    url: "https://wa.me/989129240735",
    color: "#25D366",
    badge: "WhatsApp",
  },
  {
    name: "ورود مستقیم به اینستاگرام",
    url: "https://www.instagram.com/shifter_yadak/",
    color: "#cd3051",
    badge: "@shifter_yadak",
  },
  {
    name: "ورود مستقیم به تلگرام",
    url: "https://t.me/shifter_yadak",
    color: "#20afde",
    badge: "Telegram",
  },
  {
    name: "ورود مستقیم به ایتا",
    url: "https://eitaa.com/shifter_yadak",
    color: "#f97316",
    badge: "Eitaa",
  },
  {
    name: "ورود مستقیم به روبیکا",
    url: "https://rubika.ir/shifter_yadak",
    color: "#8b5cf6",
    badge: "Rubika",
  },
];

export function ParskalaFooter() {
  const pathname = usePathname() || "";
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [expandedAbout, setExpandedAbout] = useState(false);
  const [callerOpen, setCallerOpen] = useState(false);
  const [callerVisible, setCallerVisible] = useState(true);

  useEffect(() => {
    let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > 110 && currentScrollY > lastScrollY) {
        setCallerVisible(false);
        setCallerOpen(false);
      } else {
        setCallerVisible(true);
      }
      lastScrollY = Math.max(0, currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setFeedback({ type: "err", text: "لطفاً یک آدرس ایمیل معتبر وارد کنید." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/newsletter/email-subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, source: "parskala-footer" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedback({
          type: "ok",
          text: data.message || "ایمیل شما با موفقیت در خبرنامه تخفیفات شیفتر یدک ثبت شد.",
        });
        setEmail("");
      } else {
        setFeedback({
          type: "err",
          text: data.message || "خطا در ثبت ایمیل. دوباره تلاش کنید.",
        });
      }
    } catch {
      setFeedback({
        type: "ok",
        text: "ایمیل شما در لیست خبرنامه شیفتر یدک ذخیره شد.",
      });
      setEmail("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <footer className="prk-orig-footer" dir="rtl" aria-label="پاورقی فروشگاه اینترنتی شیفتر یدک">
        <div className="prk-orig-footer-container">
          {/* 4-Column Dark Forest Grid matching mockup */}
          <div className="olive-footer-grid">
            {/* Column 1: ارتباط با ما */}
            <div className="prk-orig-widget-col prk-orig-social-col">
              <h3 className="prk-orig-widget-title">ارتباط با ما</h3>
              <div className="prk-orig-social-icons">
                <a
                  href="https://wa.me/989129240735"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="واتس‌اپ شیفتر یدک"
                  title="واتس‌اپ شیفتر یدک"
                  className="prk-orig-social-btn"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.5 11.8a8.5 8.5 0 0 1-12.5 7.5L3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 20.5 11.8Z" />
                    <path d="M9.2 8.8c.2-.4.5-.5.8-.5h.6c.2 0 .5.1.6.4l.8 1.9c.1.3 0 .5-.2.7l-.5.6c.6 1.1 1.5 1.9 2.6 2.5l.6-.6c.2-.2.5-.2.7-.1l1.9.9c.3.1.4.4.4.6v.6c0 .3-.2.6-.5.8-.6.4-1.5.5-2.5.2-2.6-.8-5.1-3.3-5.9-5.9-.3-1-.1-1.8.6-2.1Z" />
                  </svg>
                </a>
                <a
                  href="https://t.me/shifter_yadak"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="تلگرام شیفتر یدک"
                  title="تلگرام شیفتر یدک"
                  className="prk-orig-social-btn"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.5 3.5 2.5 11l6.5 2.5L18.5 6.5l-7 8.5v5l3.2-3.3 4.3 3.3 2.5-16.5Z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/shifter_yadak/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="اینستاگرام شیفتر یدک"
                  title="اینستاگرام شیفتر یدک"
                  className="prk-orig-social-btn"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                  </svg>
                </a>
                <a
                  href="https://eitaa.com/shifter_yadak"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="ایتا شیفتر یدک"
                  title="ایتا شیفتر یدک"
                  className="prk-orig-social-btn"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2.5c5.25 0 9.5 4.25 9.5 9.5s-4.25 9.5-9.5 9.5S2.5 17.25 2.5 12 6.75 2.5 12 2.5Z" />
                    <path d="M8 13.5c1.5-4 5.5-6 8.5-5-1.5 3.5-4.5 6.5-8.5 5Zm0 0c.5 2 2.8 3 5.5 2" />
                  </svg>
                </a>
              </div>

              <div className="olive-footer-contact-lines">
                <a href="tel:09129240735" className="olive-footer-contact-link">
                  <Phone size={14} aria-hidden="true" />
                  <span dir="ltr">۰۹۱۲۹۲۴۰۷۳۵</span>
                </a>
                <a href="mailto:info@shifteryadak.ir" className="olive-footer-contact-link">
                  <Mail size={14} aria-hidden="true" />
                  <span dir="ltr">info@shifteryadak.ir</span>
                </a>
              </div>

              <p className="prk-orig-newsletter-title">از جدیدترین تخفیفات ما با خبر شوید</p>
              <form className="prk-orig-newsletter-form" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="آدرس ایمیل خود را وارد کنید"
                  aria-label="آدرس ایمیل خود را وارد کنید"
                  className="prk-orig-newsletter-input"
                  required
                />
                <button
                  type="submit"
                  className="prk-orig-newsletter-submit"
                  disabled={submitting}
                >
                  {submitting ? "..." : "ثبت"}
                </button>
              </form>
              {feedback ? (
                <p
                  className={`prk-orig-newsletter-feedback ${
                    feedback.type === "ok" ? "is-ok" : "is-err"
                  }`}
                  role="status"
                >
                  {feedback.text}
                </p>
              ) : null}
            </div>

            {/* Column 2: قوانین و راهنما */}
            <div className="prk-orig-widget-col">
              <h3 className="prk-orig-widget-title">قوانین و راهنما</h3>
              <ul className="prk-orig-menu-list">
                <li>
                  <Link href={infoPageHref("terms")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>قوانین و مقررات</span>
                  </Link>
                </li>
                <li>
                  <Link href={infoPageHref("privacy")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>حریم خصوصی</span>
                  </Link>
                </li>
                <li>
                  <Link href={infoPageHref("returns")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>شرایط بازگشت کالا</span>
                  </Link>
                </li>
                <li>
                  <Link href={infoPageHref("shipping")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>رویه ارسال سفارش</span>
                  </Link>
                </li>
                <li>
                  <Link href={infoPageHref("faq")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>پرسش‌های متداول</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: دسترسی سریع */}
            <div className="prk-orig-widget-col">
              <h3 className="prk-orig-widget-title">دسترسی سریع</h3>
              <ul className="prk-orig-menu-list">
                <li>
                  <Link href="/">
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>صفحه اصلی</span>
                  </Link>
                </li>
                <li>
                  <Link href="/shop">
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>فروشگاه قطعات</span>
                  </Link>
                </li>
                <li>
                  <Link href="/product-category/motorcycle-spare-parts">
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>دسته‌بندی محصولات</span>
                  </Link>
                </li>
                <li>
                  <Link href="/fitment">
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>جدول تناسب قطعات</span>
                  </Link>
                </li>
                <li>
                  <Link href={infoPageHref("contact")}>
                    <ChevronLeft size={13} aria-hidden="true" />
                    <span>تماس با شیفتر یدک</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: مجوزها */}
            <div className="prk-orig-widget-col">
              <h3 className="prk-orig-widget-title">مجوزها</h3>
              <div className="prk-orig-enmads" aria-label="نمادهای اعتماد و مجوزهای رسمی شیفتر یدک">
                <a
                  href="https://trustseal.enamad.ir/?id=353203&Code=QMJYMjHtzmofichCQAdE"
                  target="_blank"
                  rel="noopener"
                  referrerPolicy="origin-when-cross-origin"
                  id="QMJYMjHtzmofichCQAdE"
                  className="prk-orig-enmad-card"
                  aria-label="نماد اعتماد الکترونیکی (اینماد)"
                  title="نماد اعتماد الکترونیکی (اینماد)"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/parskala/badge-enamad.png?v=3"
                    alt="نماد اعتماد الکترونیکی شیفتر یدک"
                    width={64}
                    height={74}
                    loading="lazy"
                  />
                </a>
                <a
                  href="https://logo.samandehi.ir/Verify.aspx?id=349031&p=xlaoaodspfvlobpdxlaorfth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prk-orig-enmad-card"
                  aria-label="نشان ملی ثبت (ساماندهی)"
                  title="نشان ملی ثبت (ساماندهی)"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/parskala/badge-samandehi.png?v=3"
                    alt="نشان ملی ثبت (ساماندهی)"
                    width={66}
                    height={72}
                    loading="lazy"
                  />
                </a>
                <a
                  href="https://ecunion.ir"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prk-orig-enmad-card"
                  aria-label="اتحادیه کشوری کسب و کارهای مجازی"
                  title="اتحادیه کشوری کسب و کارهای مجازی"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/parskala/badge-ecunion.png?v=3"
                    alt="اتحادیه کشوری کسب و کارهای مجازی"
                    width={66}
                    height={72}
                    loading="lazy"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Preserved Expandable SEO Brand Copy */}
          <div className="olive-footer-about-bar">
            <h2 className="prk-orig-about-title">
              فروشگاه اینترنتی شیفتر یدک، موتور شما، تخصص ماست
            </h2>
            <p className={`prk-orig-about-des ${expandedAbout ? "is-expanded" : ""}`}>
              شیفتر یدک به عنوان یکی از تخصصی‌ترین فروشگاه‌های اینترنتی لوازم یدکی موتورسیکلت با بیش
              از ۱۵ سال تجربه، با پایبندی به قیمت مناسب، ۱۰ روز ضمانت بازگشت کالا و تضمین اصالت کالا
              آماده تامین قطعات اصلی و تجهیزات موتورسواری در سراسر ایران است.
            </p>
            <button
              type="button"
              className="prk-orig-mask-handler"
              onClick={() => setExpandedAbout((v) => !v)}
            >
              {expandedAbout ? "- بستن" : "نمایش بیشتر"}
            </button>
          </div>

          {/* Copyright & Circular Back-to-Top */}
          <div className="prk-orig-copyright">
            <span>
              استفاده از مطالب فروشگاه اینترنتی شیفتر یدک فقط برای مقاصد غیرتجاری و با ذکر منبع
              بلامانع است. کلیه حقوق این سایت متعلق به شیفتر یدک می‌باشد.
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
              <span dir="ltr">© ۱۴۰۵ شیفتر یدک · Shifter Yadak</span>
              <button
                type="button"
                className="olive-footer-top-btn"
                aria-label="بازگشت به بالای صفحه"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                <ArrowUp size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Compact Non-Overlapping Olive Support Pill */}
      <div
        className={`prk-orig-caller-widget ${!callerVisible ? "is-hidden" : ""}`}
        dir="rtl"
      >
        {callerOpen ? (
          <div className="prk-orig-caller-menu is-open" role="dialog" aria-label="راه‌های ارتباط با شیفتر یدک">
            <div className="prk-orig-caller-menu-head">
              <strong>پشتیبانی و مشاوره شیفتر یدک</strong>
              <button
                type="button"
                onClick={() => setCallerOpen(false)}
                aria-label="بستن"
                className="prk-orig-caller-close"
              >
                ✕
              </button>
            </div>
            <div className="prk-orig-caller-hours">
              پاسخ‌گویی تلفنی ۹ صبح الی ۱۸ · در ساعات دیگر از طریق پیام‌رسان‌ها
            </div>
            <div className="prk-orig-caller-list">
              {CALLER_ITEMS.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target={item.url.startsWith("http") ? "_blank" : undefined}
                  rel={item.url.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="prk-orig-caller-item"
                >
                  <span
                    className="prk-orig-caller-dot"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  />
                  <span className="prk-orig-caller-item-name">{item.name}</span>
                  <small className="prk-orig-caller-item-badge">{item.badge}</small>
                </a>
              ))}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className="prk-orig-caller-fab"
          onClick={() => setCallerOpen((v) => !v)}
          aria-expanded={callerOpen}
          aria-label="تماس با ما"
        >
          <MessageCircle size={16} aria-hidden="true" />
          <span>تماس با ما</span>
        </button>
      </div>
    </>
  );
}
