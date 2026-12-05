// Author: @mabae / ahura
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, CalendarDays, Clock3, Wrench } from "lucide-react";
import ShoppingFlowHeader from "../shopping/flow-header";
import {
  formatWpPostDate,
  WP_BLOG_POSTS,
  wpPostHref,
  wpPostImage,
} from "@/lib/wp-blog";
import { INDEXABLE_ROBOTS } from "@/lib/seo-helpers";

const SITE_URL = "https://shifteryadak.ir";

export const metadata: Metadata = {
  title: "مجله و راهنمای موتورسیکلت",
  description:
    "راهنماهای فنی نگهداری موتورسیکلت، انتخاب قطعه، سرویس دوره‌ای و تشخیص ایراد از مجله شیفتر یدک.",
  robots: INDEXABLE_ROBOTS,
  alternates: {
    canonical: SITE_URL + "/blog",
    languages: {
      "fa-IR": SITE_URL + "/blog",
      "x-default": SITE_URL + "/blog",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL + "/blog",
    siteName: "شیفتر یدک",
    title: "مجله و راهنمای موتورسیکلت | شیفتر یدک",
    description:
      "راهنماهای فنی نگهداری موتورسیکلت، انتخاب قطعه و سرویس دوره‌ای.",
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "مجله و راهنمای موتورسیکلت شیفتر یدک",
      },
    ],
  },
};

const sortedPosts = [...WP_BLOG_POSTS].sort((a, b) => {
  const aDate = new Date(a.modifiedAt || a.publishedAt || 0).getTime();
  const bDate = new Date(b.modifiedAt || b.publishedAt || 0).getTime();
  return bDate - aDate;
});

const blogSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  "@id": SITE_URL + "/blog#blog",
  url: SITE_URL + "/blog",
  name: "مجله و راهنمای موتورسیکلت شیفتر یدک",
  inLanguage: "fa-IR",
  publisher: { "@id": SITE_URL + "/#organization" },
  blogPost: sortedPosts.map((post) => ({
    "@type": "BlogPosting",
    headline: post.title,
    url: SITE_URL + wpPostHref(post.slug),
    datePublished: post.publishedAt,
    dateModified: post.modifiedAt || post.publishedAt,
    image: SITE_URL + wpPostImage(post.image),
  })),
};

export default function BlogPage() {
  return (
    <main className="shopping-page editorial-page editorial-page--blog" dir="rtl">
      <ShoppingFlowHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogSchema).replace(/</g, "\\u003c"),
        }}
      />

      <div className="editorial-content">
        <nav aria-label="مسیر صفحه" className="editorial-breadcrumb">
          <Link href="/">صفحه اصلی</Link>
          <span aria-hidden="true">/</span>
          <strong>مجله و راهنما</strong>
        </nav>

        <header className="editorial-hero editorial-hero--blog">
          <div className="editorial-hero-copy">
            <span className="editorial-eyebrow">
              <BookOpen size={15} aria-hidden="true" />
              دانشنامه فنی شیفتر یدک
            </span>
            <h1>راهنمای نگهداری و انتخاب قطعات موتورسیکلت</h1>
            <p>
              تجربه‌های فنی و راهنمای خرید برای سرویس بهتر موتور، انتخاب قطعه
              درست و نگهداری مطمئن‌تر.
            </p>
            <div className="editorial-hero-actions">
              <Link href="/guide" className="editorial-button editorial-button--light">
                راهنمای سرویس دوره‌ای
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
              <Link href="/find-parts" className="editorial-button editorial-button--outline">
                پیدا کردن قطعه
                <Wrench size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="editorial-hero-stat" aria-label="تعداد مقاله‌ها">
            <BookOpen size={27} aria-hidden="true" />
            <strong>{WP_BLOG_POSTS.length.toLocaleString("fa-IR")}</strong>
            <span>راهنمای فنی</span>
          </div>
        </header>

        <section className="editorial-listing" aria-labelledby="blog-list-title">
          <div className="editorial-section-heading">
            <div>
              <span className="editorial-section-kicker">برای نگهداری بهتر موتور</span>
              <h2 id="blog-list-title">همه مقاله‌ها</h2>
            </div>
            <span className="editorial-count">
              {WP_BLOG_POSTS.length.toLocaleString("fa-IR")} مقاله
            </span>
          </div>

          <div className="editorial-card-grid">
            {sortedPosts.map((post, index) => (
              <article className="editorial-article-card" key={post.slug}>
                <Link
                  href={wpPostHref(post.slug)}
                  className="editorial-article-card-link"
                  aria-label={"خواندن مقاله " + post.title}
                >
                  <span className="editorial-card-image">
                    <Image
                      src={wpPostImage(post.image)}
                      alt={post.title}
                      fill
                      sizes="(max-width: 700px) 100vw, (max-width: 1080px) 50vw, 33vw"
                      unoptimized
                      loading={index < 3 ? "eager" : "lazy"}
                      priority={index < 3}
                    />
                    <span className="editorial-image-badge">
                      {post.categories?.[0] || "راهنمای موتورسیکلت"}
                    </span>
                  </span>
                  <span className="editorial-card-copy">
                    <span className="editorial-card-meta">
                      <span>
                        <CalendarDays size={14} aria-hidden="true" />
                        {formatWpPostDate(post.publishedAt || post.modifiedAt)}
                      </span>
                      <span>
                        <Clock3 size={14} aria-hidden="true" />
                        راهنمای فنی
                      </span>
                    </span>
                    <strong className="editorial-card-title">{post.title}</strong>
                    <span className="editorial-card-excerpt">{post.excerpt}</span>
                    <span className="editorial-card-read">
                      ادامه مطلب
                      <ArrowLeft size={15} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
