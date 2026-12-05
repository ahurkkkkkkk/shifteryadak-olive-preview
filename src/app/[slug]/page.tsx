// Author: @mabae / ahura
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CreditCard,
  Headset,
  MapPin,
  Newspaper,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import ShoppingFlowHeader from "../shopping/flow-header";
import {
  INFO_PAGE_CANONICAL,
  INFO_PAGE_TITLES,
  STORE_CONTACT,
  WORDPRESS_PAGES,
  infoPageHref,
  resolveInfoPageKey,
  type InfoBlock,
  type InfoPageKey,
} from "@/lib/info-pages";
import {
  findWpBlogPost,
  formatWpPostDate,
  WP_BLOG_POSTS,
  wpPostHref,
  wpPostImage,
} from "@/lib/wp-blog";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import { INDEXABLE_ROBOTS, encodeSlugPath, truncateMetaDescription } from "@/lib/seo-helpers";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://shifteryadak.ir"
).replace(/\/+$/, "");

interface PageProps {
  params: Promise<{ slug: string }>;
}

const DESCRIPTIONS: Record<InfoPageKey, string> = {
  "order-process":
    "مراحل ثبت سفارش در فروشگاه اینترنتی شیفتر یدک؛ از جستجوی قطعه تا پرداخت، ارسال و پیگیری سفارش.",
  shipping:
    "روش‌های ارسال سفارش، هزینه حمل و شرایط ارسال رایگان در فروشگاه اینترنتی شیفتر یدک.",
  payment:
    "شیوه‌های پرداخت در شیفتر یدک: پرداخت آنلاین امن با کارت بانکی از طریق درگاه‌های پرداخت رسمی.",
  returns:
    "رویه بازگرداندن کالا و ضمانت بازگشت در فروشگاه اینترنتی لوازم یدکی موتورسیکلت شیفتر یدک.",
  privacy:
    "سیاست حریم خصوصی فروشگاه اینترنتی شیفتر یدک؛ جمع‌آوری، استفاده و محافظت از اطلاعات شخصی.",
  terms: "شرایط استفاده از فروشگاه اینترنتی لوازم یدکی موتورسیکلت شیفتر یدک.",
  faq: "پاسخ پرسش‌های متداول درباره ارسال، پرداخت، لغو سفارش، بازگشت کالا و گارانتی در شیفتر یدک.",
  contact:
    "راه‌های تماس با شیفتر یدک: شماره تماس، ایمیل، پشتیبانی ۲۴ ساعته و آدرس فروشگاه حضوری در تهران.",
  about:
    "درباره شیفتر یدک؛ ۱۵ سال سابقه تخصصی در فروش و توزیع لوازم یدکی موتورسیکلت و فروشگاه اینترنتی سراسر ایران.",
  newsroom:
    "اتاق خبر شیفتر یدک: اطلاعیه‌های فروشگاه، شرایط ارسال، ضمانت بازگشت و کانال‌های خبری رسمی.",
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = findWpBlogPost(slug);
  if (post) {
    const canonicalUrl = `${SITE_URL}/${encodeSlugPath(post.slug)}`;
    const description = truncateMetaDescription(post.excerpt || post.title);
    const image = wpPostImage(post.image);
    return {
      title: post.title,
      description,
      robots: INDEXABLE_ROBOTS,
      alternates: {
        canonical: canonicalUrl,
        languages: { "fa-IR": canonicalUrl, "x-default": canonicalUrl },
      },
      openGraph: {
        type: "article",
        locale: "fa_IR",
        url: canonicalUrl,
        siteName: "شیفتر یدک",
        title: post.title,
        description,
        publishedTime: post.publishedAt,
        modifiedTime: post.modifiedAt || post.publishedAt,
        images: [{ url: image, alt: post.title }],
      },
      twitter: { card: "summary_large_image", title: post.title, description, images: [image] },
    };
  }
  const key = resolveInfoPageKey(slug);
  if (!key) return { title: "صفحه پیدا نشد" };
  const canonicalUrl = `${SITE_URL}/${encodeSlugPath(INFO_PAGE_CANONICAL[key])}`;
  const rawTitle = INFO_PAGE_TITLES[key];
  const seoTitle = rawTitle.includes("شیفتر یدک")
    ? { absolute: `${rawTitle} | فروشگاه آنلاین قطعات موتورسیکلت` }
    : rawTitle;
  return {
    title: seoTitle,
    description: DESCRIPTIONS[key],
    robots: INDEXABLE_ROBOTS,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        "fa-IR": canonicalUrl,
        "x-default": canonicalUrl,
      },
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      url: canonicalUrl,
      siteName: "شیفتر یدک",
      title: rawTitle.includes("شیفتر یدک")
        ? `${rawTitle} | فروشگاه آنلاین قطعات موتورسیکلت`
        : `${rawTitle} | شیفتر یدک`,
      description: DESCRIPTIONS[key],
    },
  };
}

export function generateStaticParams() {
  return WP_BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

function WpArticlePage({ slug }: { slug: string }) {
  const post = findWpBlogPost(slug);
  if (!post) return null;
  const relatedPosts = WP_BLOG_POSTS.filter((item) => item.slug !== post.slug).slice(0, 3);
  const canonicalUrl = `${SITE_URL}/${encodeSlugPath(post.slug)}`;
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${canonicalUrl}#article`,
    headline: post.title,
    description: post.excerpt,
    image: [`${SITE_URL}${wpPostImage(post.image)}`],
    datePublished: post.publishedAt,
    dateModified: post.modifiedAt || post.publishedAt,
    inLanguage: "fa-IR",
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Organization", name: "شیفتر یدک" },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <main className="shopping-page editorial-page editorial-page--article" dir="rtl">
      <ShoppingFlowHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, "\\u003c") }}
      />
      <div className="editorial-content">
        <nav aria-label="مسیر صفحه" className="editorial-breadcrumb">
          <Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span>
          <Link href="/blog">مجله و راهنما</Link><span aria-hidden="true">/</span>
          <strong>{post.title}</strong>
        </nav>
        <article>
          <header className="editorial-article-hero">
            <div className="editorial-article-heading">
              <span className="editorial-eyebrow"><BookOpen size={15} aria-hidden="true" /> راهنمای فنی شیفتر یدک</span>
              <h1>{post.title}</h1>
              {post.excerpt ? <p>{post.excerpt}</p> : null}
              <span className="editorial-article-date"><CalendarDays size={15} aria-hidden="true" /> {formatWpPostDate(post.publishedAt || post.modifiedAt)}</span>
            </div>
            <div className="editorial-article-cover">
              <Image src={wpPostImage(post.image)} alt={post.title} fill priority unoptimized sizes="(max-width: 760px) 100vw, 1120px" />
            </div>
          </header>
          <div className="editorial-article-layout">
            <div className="editorial-article-body" dangerouslySetInnerHTML={{ __html: post.content }} />
            <aside className="editorial-article-aside">
              <span className="editorial-section-kicker">فروشگاه شیفتر یدک</span>
              <strong>قطعه مناسب موتورت را پیدا کن</strong>
              <p>برای دیدن قطعات و تجهیزات موجود، وارد فروشگاه شو یا مدل قطعه را جستجو کن.</p>
              <Link href="/shop" className="editorial-button editorial-button--primary">رفتن به فروشگاه <ArrowLeft size={15} aria-hidden="true" /></Link>
            </aside>
          </div>
        </article>
        <section className="editorial-related" aria-labelledby="related-posts-title">
          <div className="editorial-section-heading"><div><span className="editorial-section-kicker">مطالعه بیشتر</span><h2 id="related-posts-title">راهنماهای دیگر</h2></div><Link href="/blog">همه مقاله‌ها <ArrowLeft size={14} aria-hidden="true" /></Link></div>
          <div className="editorial-card-grid editorial-card-grid--related">
            {relatedPosts.map((item) => (
              <Link href={wpPostHref(item.slug)} className="editorial-article-card editorial-related-card" key={item.slug}>
                <span className="editorial-card-image"><Image src={wpPostImage(item.image)} alt={item.title} fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized /></span>
                <span className="editorial-card-copy"><strong className="editorial-card-title">{item.title}</strong><span className="editorial-card-read">ادامه مطلب <ArrowLeft size={15} aria-hidden="true" /></span></span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

const HELP_LINKS: { key: InfoPageKey; icon: typeof Truck }[] = [
  { key: "order-process", icon: PackageCheck },
  { key: "shipping", icon: Truck },
  { key: "payment", icon: CreditCard },
  { key: "returns", icon: RotateCcw },
  { key: "faq", icon: Headset },
  { key: "privacy", icon: ShieldCheck },
];

function Blocks({ blocks }: { blocks: InfoBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "steps") {
          return (
            <section className="info-section" key={index}>
              {block.title ? <h2 className="info-section-title">{block.title}</h2> : null}
              <ol className="info-steps">
                {block.items.map((item, i) => (
                  <li className="info-step" key={item.title + i}>
                    <span className="info-step-number">{toPersianDigits(i + 1)}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          );
        }
        if (block.type === "cards") {
          return (
            <section className="info-section" key={index}>
              <div className="info-card-grid">
                {block.items.map((item) => (
                  <article className="info-card" key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </article>
                ))}
              </div>
            </section>
          );
        }
        if (block.type === "rates") {
          return (
            <section className="info-section" key={index}>
              <h2 className="info-section-title">نرخ حمل و نقل</h2>
              <div className="info-rate-grid">
                {block.rows.map((row, i) =>
                  row[0] === "free" ? (
                    <article className="info-rate is-free" key={i}>
                      <span className="info-rate-tag">ارسال رایگان</span>
                      <strong>{row[1]}</strong>
                      <p>
                        برای سفارش‌های بالای{" "}
                        <b>{formatPriceToman(row[2] * 1000)}</b>
                      </p>
                    </article>
                  ) : (
                    <article className="info-rate" key={i}>
                      <span className="info-rate-tag">نرخ ثابت</span>
                      <strong>{row[1]}</strong>
                      <p>
                        زیر {formatPriceToman(row[2] * 1000)}:{" "}
                        <b>{formatPriceToman(row[3] * 1000)}</b>
                      </p>
                    </article>
                  ),
                )}
              </div>
            </section>
          );
        }
        if (block.type === "notes") {
          if (block.items.length === 0) return null;
          return (
            <section className="info-section" key={index}>
              <div className="info-note-box">
                {block.items.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            </section>
          );
        }
        if (block.type === "faq") {
          return (
            <section className="info-section" key={index}>
              <div className="info-faq">
                {block.items.map((item, i) => (
                  <details className="info-faq-item" key={item.q} open={i === 0}>
                    <summary>{item.q}</summary>
                    <div
                      className="info-prose"
                      dangerouslySetInnerHTML={{ __html: item.a }}
                    />
                  </details>
                ))}
              </div>
            </section>
          );
        }
        return (
          <section className="info-section" key={index}>
            <div
              className="info-prose info-prose-card"
              dangerouslySetInnerHTML={{ __html: block.html }}
            />
          </section>
        );
      })}
    </>
  );
}

function ContactBlocks() {
  const c = STORE_CONTACT;
  return (
    <>
      <section className="info-section">
        <div className="info-card-grid">
          <a className="info-card info-card-link" href={`tel:${c.phone}`}>
            <span className="info-card-label">شماره تماس و پشتیبانی</span>
            <strong dir="ltr">{c.phoneDisplay}</strong>
            <p>زمان پاسخ‌گویی تلفنی از ۹ صبح الی ۱۸ و در ساعت‌های دیگر فقط از طریق فضای مجازی</p>
          </a>
          <a className="info-card info-card-link" href={`mailto:${c.email}`}>
            <span className="info-card-label">ایمیل پشتیبانی</span>
            <strong dir="ltr">{c.email}</strong>
            <p>هفت روز هفته پاسخگوی شما هستیم</p>
          </a>
          <article className="info-card">
            <span className="info-card-label">آدرس فروش حضوری</span>
            <strong>
              <MapPin size={16} aria-hidden="true" /> تهران، میدان رازی
            </strong>
            <p>{c.address}</p>
          </article>
        </div>
      </section>

      <section className="info-section">
        <h2 className="info-section-title">ارتباط سریع در شبکه‌های اجتماعی</h2>
        <div className="info-chip-row">
          <a className="info-chip" href={c.whatsapp} target="_blank" rel="noopener noreferrer">
            واتس‌اپ
          </a>
          <a className="info-chip" href={c.telegram} target="_blank" rel="noopener noreferrer">
            تلگرام
          </a>
          <a className="info-chip" href={c.instagram} target="_blank" rel="noopener noreferrer">
            اینستاگرام
          </a>
          <a className="info-chip" href={c.eitaa} target="_blank" rel="noopener noreferrer">
            ایتا
          </a>
          <a className="info-chip" href={c.rubika} target="_blank" rel="noopener noreferrer">
            روبیکا
          </a>
          <a className="info-chip" href={c.aparat} target="_blank" rel="noopener noreferrer">
            آپارات
          </a>
        </div>
      </section>

      <section className="info-section">
        <h2 className="info-section-title">موقعیت فروشگاه روی نقشه</h2>
        <div className="info-map">
          <iframe
            src={c.mapEmbed}
            title="موقعیت فروشگاه شیفتر یدک روی نقشه"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
}

function AboutBlocks() {
  return (
    <>
      <section className="info-section">
        <div className="info-prose info-prose-card">
          <p>با سلام خدمت شما مشتریان و مخاطبان عزیز و گرامی</p>
          <p>
            ما در شیفتر یدک با ۱۵ سال سابقه تخصصی در حوزه فروش و توزیع انواع لوازم
            یدکی موتور سیکلت، بر آن شدیم تا با راه‌اندازی فروشگاه اینترنتی، خدمات خود را
            به سراسر کشور عزیزمان ایران گسترش دهیم.
          </p>
          <p>هدف ما ارائه بهترین خدمات با بالاترین کیفیت ممکن به شما سروران عزیز است.</p>
          <p>
            <strong>شعار شیفتر یدک همیشه این بوده و هست:</strong> موتور شما، تخصص ماست و تحت هر شرایطی حق با
            مشتری است.
          </p>
          <p>
            با توجه به این شعار همیشه در پی راه‌هایی هستیم تا بتوانیم باکیفیت‌ترین
            محصولات و همچنین خدماتی که شایسته شماست را ارائه نماییم تا رضایت حداکثری شما
            را جلب کنیم.
          </p>
          <p>
            امید است در این راه با تلاش بی‌وقفه تیم شیفتر یدک محصولات و خدماتی را به شما
            ارائه نماییم که همیشه با شنیدن اسم شیفتر یدک، بهترین خدمات و کیفیت در ذهن
            شما تداعی شود. ایران و ایرانی همیشه شایسته بهترین‌هاست.
          </p>
        </div>
      </section>

      <section className="info-section">
        <h2 className="info-section-title">سه اصل شیفتر یدک</h2>
        <div className="info-card-grid">
          <article className="info-card">
            <h3>قیمت مناسب</h3>
            <p>قیمت‌گذاری منصفانه قطعات یدکی و لوازم موتورسیکلت برای همه مشتریان.</p>
          </article>
          <article className="info-card">
            <h3>۱۰ روز ضمانت بازگشت کالا</h3>
            <p>
              در صورت نارضایتی یا عدم تطبیق کالا، شرایط بازگشت را در{" "}
              <Link href={infoPageHref("returns")}>رویه‌های بازگرداندن کالا</Link> ببینید.
            </p>
          </article>
          <article className="info-card">
            <h3>تضمین اصل‌بودن کالا</h3>
            <p>تامین قطعات اصلی و بررسی کیفیت پیش از بسته‌بندی و ارسال سفارش.</p>
          </article>
        </div>
      </section>

      <section className="info-section">
        <div className="info-cta">
          <div>
            <h2>قطعه موتور خود را پیدا کنید</h2>
            <p>جستجو با نام، کد فنی یا حتی با عکس قطعه.</p>
          </div>
          <div className="info-cta-actions">
            <Link className="shopping-primary-button" href="/search">
              جستجوی حرفه‌ای قطعه
            </Link>
            <Link className="shopping-secondary-button" href={infoPageHref("contact")}>
              تماس با شیفتر یدک
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function NewsroomBlocks() {
  const c = STORE_CONTACT;
  const announcements = [
    {
      title: "ارسال رایگان سفارش‌ها",
      text: "حمل و نقل رایگان برای خرید بالای ۴۰ میلیون تومان (هزینه بسته‌بندی ۷۰٬۰۰۰ تومان جداگانه روی فاکتور).",
      href: infoPageHref("shipping"),
      cta: "رویه ارسال سفارش",
    },
    {
      title: "ضمانت بازگشت کالا",
      text: "ضمانت بازگشت بی‌قید و شرط در صورت نارضایتی، عدم تطبیق کالا یا آسیب‌دیدگی ناشی از ارسال.",
      href: infoPageHref("returns"),
      cta: "رویه‌های بازگرداندن کالا",
    },
    {
      title: "ثبت‌نام ساده با شماره موبایل",
      text: "ورود و ثبت‌نام با شماره موبایل و کد تایید؛ پیگیری سفارش‌ها از حساب کاربری.",
      href: "/account",
      cta: "حساب کاربری",
    },
    {
      title: "جستجوی قطعه با عکس",
      text: "اسم قطعه را نمی‌دانید؟ عکس آن را بارگذاری کنید تا قطعه نزدیک به آن را پیدا کنید.",
      href: "/search",
      cta: "جستجوی حرفه‌ای قطعه",
    },
    {
      title: "زمان پاسخ‌گویی تلفنی و فضای مجازی",
      text: "زمان پاسخ‌گویی تلفنی از ۹ صبح الی ۱۸ و در ساعت‌های دیگر فقط از طریق فضای مجازی.",
      href: infoPageHref("contact"),
      cta: "تماس با شیفتر یدک",
    },
    {
      title: "پرداخت امن آنلاین",
      text: "پرداخت آنلاین با کارت بانکی از طریق درگاه بانک سامان و پرداخت اقساطی بجت‌پی.",
      href: infoPageHref("payment"),
      cta: "شیوه‌های پرداخت",
    },
  ];
  return (
    <>
      <section className="info-section">
        <h2 className="info-section-title">اطلاعیه‌های فروشگاه</h2>
        <div className="info-card-grid">
          {announcements.map((item) => (
            <article className="info-card" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link className="info-card-cta" href={item.href}>
                {item.cta} ←
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="info-section">
        <h2 className="info-section-title">اخبار و جشنواره‌ها را از کجا دنبال کنیم؟</h2>
        <div className="info-note-box">
          <p>
            شیفتر یدک تمامی اخبار، رویدادها و جشنواره‌ها را از طریق پیامک مخصوص سایت، ایمیل
            خبرنامه و شبکه‌های اجتماعی رسمی خود به اطلاع مشتریان می‌رساند.
          </p>
          <div className="info-chip-row">
            <a className="info-chip" href={c.instagram} target="_blank" rel="noopener noreferrer">
              اینستاگرام
            </a>
            <a className="info-chip" href={c.telegram} target="_blank" rel="noopener noreferrer">
              تلگرام
            </a>
            <a className="info-chip" href={c.eitaa} target="_blank" rel="noopener noreferrer">
              ایتا
            </a>
            <a className="info-chip" href={c.aparat} target="_blank" rel="noopener noreferrer">
              آپارات
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

export default async function InfoPage({ params }: PageProps) {
  const { slug } = await params;
  const post = findWpBlogPost(slug);
  if (post) return <WpArticlePage slug={post.slug} />;
  const key = resolveInfoPageKey(slug);
  if (!key) notFound();

  const wp = WORDPRESS_PAGES[key];
  const heading =
    key === "contact"
      ? "تماس با شیفتر یدک"
      : key === "about"
        ? "درباره شیفتر یدک"
        : key === "newsroom"
          ? "اتاق خبر شیفتر یدک"
          : (wp?.heading || INFO_PAGE_TITLES[key]);
  const lead =
    key === "contact"
      ? "زمان پاسخ‌گویی تلفنی از ۹ صبح الی ۱۸ و در ساعت‌های دیگر فقط از طریق فضای مجازی پاسخگوی شما هستیم."
      : key === "about"
        ? "۱۵ سال تجربه تخصصی در فروش و توزیع لوازم یدکی موتورسیکلت، حالا در فروشگاه اینترنتی سراسر ایران."
        : key === "newsroom"
          ? "آخرین اطلاعیه‌ها، شرایط ارسال و ضمانت‌های فروشگاه شیفتر یدک در یک صفحه."
          : (wp?.lead ?? "");
  const eyebrow = wp?.eyebrow ?? "با شیفتر یدک";
  const canonicalUrl = `${SITE_URL}/${encodeSlugPath(INFO_PAGE_CANONICAL[key])}`;
  const faqEntities =
    key === "faq" && wp?.blocks
      ? wp.blocks
          .filter((b): b is Extract<InfoBlock, { type: "faq" }> => b.type === "faq")
          .flatMap((b) =>
            b.items.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.a.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
              },
            })),
          )
      : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type":
          key === "faq"
            ? "FAQPage"
            : key === "contact"
              ? "ContactPage"
              : key === "about"
                ? "AboutPage"
                : "WebPage",
        "@id": `${canonicalUrl}#page`,
        name: INFO_PAGE_TITLES[key],
        url: canonicalUrl,
        inLanguage: "fa-IR",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        ...(faqEntities && faqEntities.length > 0 ? { mainEntity: faqEntities } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "شیفتر یدک", item: `${SITE_URL}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: INFO_PAGE_TITLES[key],
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  const Icon =
    key === "newsroom"
      ? Newspaper
      : key === "about"
        ? Store
        : key === "contact"
          ? Headset
          : key === "privacy" || key === "terms"
            ? ShieldCheck
            : key === "shipping"
              ? Truck
              : key === "payment"
                ? CreditCard
                : key === "returns"
                  ? RotateCcw
                  : key === "faq"
                    ? Headset
                    : PackageCheck;

  return (
    <main className="shopping-page info-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ShoppingFlowHeader />

      <nav aria-label="مسیر صفحه" className="info-breadcrumb">
        <Link href="/">شیفتر یدک</Link>
        <span aria-hidden="true">/</span>
        <strong>{INFO_PAGE_TITLES[key]}</strong>
      </nav>

      <header className="info-hero">
        <span className="info-hero-icon" aria-hidden="true">
          <Icon size={26} />
        </span>
        <div>
          <span className="shopping-eyebrow">{eyebrow}</span>
          <h1>{heading}</h1>
          {lead ? <p>{lead}</p> : null}
        </div>
      </header>

      <div className="info-layout">
        <div className="info-content">
          {key === "contact" ? (
            <ContactBlocks />
          ) : key === "about" ? (
            <AboutBlocks />
          ) : key === "newsroom" ? (
            <NewsroomBlocks />
          ) : wp ? (
            <Blocks blocks={wp.blocks} />
          ) : null}
        </div>

        <aside className="info-aside" aria-label="راهنمای خرید و صفحات مرتبط">
          <h2>راهنمای خرید</h2>
          <ul>
            {HELP_LINKS.map(({ key: linkKey, icon: LinkIcon }) => (
              <li key={linkKey}>
                <Link
                  href={infoPageHref(linkKey)}
                  aria-current={linkKey === key ? "page" : undefined}
                >
                  <LinkIcon size={16} aria-hidden="true" />
                  <span>{INFO_PAGE_TITLES[linkKey]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="info-aside-contact">
            <strong>نیاز به راهنمایی دارید؟</strong>
            <a href={`tel:${STORE_CONTACT.phone}`} dir="ltr">
              {STORE_CONTACT.phoneDisplay}
            </a>
            <Link href={infoPageHref("contact")}>همه راه‌های تماس</Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
