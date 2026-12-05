// Author: @mabae / ahura
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, CalendarDays, ShieldCheck, Wrench } from "lucide-react";
import ShoppingFlowHeader from "../shopping/flow-header";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";
import { formatWpPostDate, WP_BLOG_POSTS, wpPostHref, wpPostImage, type WpBlogPost } from "@/lib/wp-blog";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://shifteryadak.ir").replace(/\/+$/, "");

export const metadata: Metadata = {
  robots: INDEXABLE_ROBOTS,
  title: "راهنمای تعمیر و سرویس دوره‌ای موتورسیکلت",
  description: "راهنمای سرویس دوره‌ای موتورسیکلت، نگهداری قطعات مصرفی و انتخاب قطعه مناسب از مجله شیفتر یدک.",
  alternates: { canonical: `${SITE_URL}/guide`, languages: { "fa-IR": `${SITE_URL}/guide`, "x-default": `${SITE_URL}/guide` } },
  openGraph: { type: "article", locale: "fa_IR", url: `${SITE_URL}/guide`, siteName: "شیفتر یدک", title: "راهنمای سرویس موتورسیکلت | شیفتر یدک", description: "راهنمای فنی نگهداری و انتخاب قطعات موتورسیکلت." },
};

const MAINTENANCE_SCHEDULE = [
  { part: "روغن موتور و فیلتر روغن", honda125: "هر ۱,۰۰۰ کیلومتر", click150: "هر ۱,۵۰۰ کیلومتر", ns200: "هر ۲,۵۰۰ کیلومتر", categoryUrl: "/product-category/motorcycle-engine-parts" },
  { part: "لنت ترمز جلو و عقب", honda125: "هر ۶,۰۰۰ تا ۸,۰۰۰ کیلومتر", click150: "هر ۵,۰۰۰ تا ۷,۰۰۰ کیلومتر", ns200: "هر ۷,۰۰۰ تا ۱۰,۰۰۰ کیلومتر", categoryUrl: "/product-category/motorcycle-brake-safety" },
  { part: "شمع موتور (استاندارد / ایریدیوم)", honda125: "هر ۸,۰۰۰ کیلومتر", click150: "هر ۱۰,۰۰۰ کیلومتر", ns200: "هر ۱۲,۰۰۰ تا ۲۰,۰۰۰ کیلومتر", categoryUrl: "/product-category/motorcycle-electrical-system" },
  { part: "دیسک و صفحه کلاچ / تسمه گیربکس CVT", honda125: "هر ۱۵,۰۰۰ تا ۲۰,۰۰۰ کیلومتر", click150: "تسمه هر ۱۸,۰۰۰ تا ۲۲,۰۰۰ کیلومتر", ns200: "هر ۲۵,۰۰۰ کیلومتر", categoryUrl: "/product-category/motorcycle-engine-parts" },
  { part: "ست زنجیر و خورشیدی", honda125: "هر ۱۵,۰۰۰ کیلومتر", click150: "گیربکس اتوماتیک CVT", ns200: "هر ۱۸,۰۰۰ تا ۲۲,۰۰۰ کیلومتر (اورینگ‌دار)", categoryUrl: "/product-category/motorcycle-power-transmission" },
];

const FEATURED_SLUGS = [
  "benelli-motorcycle-oil-capacity",
  "motorcycle-gearbox-oil-location",
  "motorcycle-oil-change-price",
];
const featuredPosts = FEATURED_SLUGS.map((slug) => WP_BLOG_POSTS.find((post) => post.slug === slug)).filter((post): post is WpBlogPost => Boolean(post));
const guidePosts = featuredPosts.length ? featuredPosts : WP_BLOG_POSTS.slice(0, 3);

export default function GuidePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": `${SITE_URL}/guide#article`, headline: "راهنمای سرویس دوره‌ای موتورسیکلت و انتخاب قطعات مصرفی", description: "راهنمای کاربردی سرویس دوره‌ای و زمان بازبینی قطعات موتورسیکلت.", inLanguage: "fa-IR", image: guidePosts.map((post) => `${SITE_URL}${wpPostImage(post.image)}`), author: { "@type": "Organization", name: "شیفتر یدک" }, publisher: { "@id": `${SITE_URL}/#organization` }, mainEntityOfPage: `${SITE_URL}/guide` },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "شیفتر یدک", item: SITE_URL }, { "@type": "ListItem", position: 2, name: "راهنمای سرویس موتورسیکلت", item: `${SITE_URL}/guide` }] },
    ],
  };

  return (
    <main className="shopping-page editorial-page editorial-page--guide" dir="rtl">
      <ShoppingFlowHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="editorial-content">
        <nav aria-label="مسیر صفحه" className="editorial-breadcrumb"><Link href="/">صفحه اصلی</Link><span aria-hidden="true">/</span><strong>راهنمای سرویس موتورسیکلت</strong></nav>
        <header className="editorial-hero editorial-hero--guide">
          <div className="editorial-hero-copy">
            <span className="editorial-eyebrow"><Wrench size={15} aria-hidden="true" /> راهنمای نگهداری و سرویس</span>
            <h1>سرویس به‌موقع، موتور آماده‌تر</h1>
            <p>زمان بازبینی قطعات مصرفی به مدل موتور، مسیر و شیوه استفاده بستگی دارد. این جدول نقطه شروعی برای نگهداری منظم است؛ دفترچه راهنمای سازنده را هم بررسی کنید.</p>
            <div className="editorial-hero-actions"><a href="#maintenance-schedule" className="editorial-button editorial-button--light">دیدن جدول سرویس <ArrowLeft size={16} aria-hidden="true" /></a><Link href="/find-parts" className="editorial-button editorial-button--outline">پیدا کردن قطعه <Wrench size={15} aria-hidden="true" /></Link></div>
          </div>
          <div className="editorial-hero-stat"><ShieldCheck size={28} aria-hidden="true" /><strong>۵</strong><span>گروه قطعه مصرفی</span></div>
        </header>

        <section className="editorial-listing" aria-labelledby="guide-articles-title">
          <div className="editorial-section-heading"><div><span className="editorial-section-kicker">مقاله‌های منتخب از آرشیو وردپرس</span><h2 id="guide-articles-title">راهنماهای فنی و کاربردی</h2></div><Link href="/blog">رفتن به مجله <ArrowLeft size={14} aria-hidden="true" /></Link></div>
          <div className="editorial-card-grid editorial-card-grid--featured">
            {guidePosts.map((post, index) => <article className="editorial-article-card" key={post.slug}><Link href={wpPostHref(post.slug)} className="editorial-article-card-link"><span className="editorial-card-image"><Image src={wpPostImage(post.image)} alt={post.title} fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized priority={index === 0} /><span className="editorial-image-badge">{post.categories?.[0] || "راهنمای فنی"}</span></span><span className="editorial-card-copy"><span className="editorial-card-meta"><span><CalendarDays size={14} aria-hidden="true" />{formatWpPostDate(post.publishedAt || post.modifiedAt)}</span></span><strong className="editorial-card-title">{post.title}</strong><span className="editorial-card-excerpt">{post.excerpt}</span><span className="editorial-card-read">مطالعه راهنما <ArrowLeft size={15} aria-hidden="true" /></span></span></Link></article>)}
          </div>
        </section>

        <section className="editorial-schedule" id="maintenance-schedule" aria-labelledby="schedule-table-heading">
          <div className="editorial-section-heading"><div><span className="editorial-section-kicker">برنامه پیشنهادی</span><h2 id="schedule-table-heading">جدول بازبینی قطعات مصرفی</h2></div><span className="editorial-muted">بر اساس کیلومتر کارکرد</span></div>
          <div className="editorial-table-scroll"><table><thead><tr><th>قطعه</th><th>هوندا ۱۲۵</th><th>کلیک ۱۵۰</th><th>پالس NS200 / آپاچی / بنلی</th><th>قطعات</th></tr></thead><tbody>{MAINTENANCE_SCHEDULE.map((row) => <tr key={row.part}><th scope="row">{row.part}</th><td>{row.honda125}</td><td>{row.click150}</td><td>{row.ns200}</td><td><Link href={row.categoryUrl}>مشاهده قطعات <ArrowLeft size={13} aria-hidden="true" /></Link></td></tr>)}</tbody></table></div>
          <p className="editorial-note">این بازه‌ها راهنمای عمومی هستند. شرایط رانندگی، کیفیت قطعه و دستورالعمل کارخانه می‌تواند زمان سرویس را تغییر دهد.</p>
        </section>

        <section className="editorial-tip-grid" aria-label="نکات نگهداری">
          <article><span className="editorial-tip-icon"><Wrench size={19} aria-hidden="true" /></span><h2>به صدا و لرزش تازه توجه کن</h2><p>تغییر صدای موتور، ترمز یا انتقال قدرت می‌تواند نشانه نیاز به بررسی باشد. قطعه را پیش از خرابی جدی ارزیابی کن.</p></article>
          <article><span className="editorial-tip-icon"><ShieldCheck size={19} aria-hidden="true" /></span><h2>قطعه سازگار انتخاب کن</h2><p>مدل و سال ساخت موتورت را با مشخصات قطعه تطبیق بده. در صورت تردید، از فروشگاه راهنمایی بگیر.</p></article>
          <article><span className="editorial-tip-icon"><BookOpen size={19} aria-hidden="true" /></span><h2>راهنمای کامل را بخوان</h2><p>در مجله شیفتر یدک، راهنماهای نگهداری و نکات انتخاب قطعه را همراه با تصاویر آرشیو اصلی ببین.</p><Link href="/blog">رفتن به مجله <ArrowLeft size={13} aria-hidden="true" /></Link></article>
        </section>
      </div>
    </main>
  );
}
