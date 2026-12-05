// Author: @mabae / ahura
import postData from "./wp-posts.sanitized.json";
import { encodeSlugPath } from "./seo-helpers";

export interface WpBlogPost {
  id: number | string;
  slug: string;
  rawSlug?: string;
  title: string;
  excerpt: string;
  content: string;
  publishedAt?: string;
  modifiedAt?: string;
  image?: string;
  categories?: string[];
}

const data = postData as { posts: WpBlogPost[] };

export const WP_BLOG_POSTS = data.posts;
const POSTS_BY_SLUG = new Map(
  WP_BLOG_POSTS.map((post) => [normalizePostSlug(post.slug), post]),
);

function normalizePostSlug(value: string): string {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded
    .replace(/[\u200c\u200d]/g, "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
}

export function findWpBlogPost(slug: string): WpBlogPost | null {
  return POSTS_BY_SLUG.get(normalizePostSlug(slug)) ?? null;
}

export function wpPostHref(slug: string): string {
  return "/" + encodeSlugPath(slug);
}

export function wpPostImage(image?: string): string {
  if (image?.startsWith("/wp-content/uploads/")) return image;
  return "/shiftery-logo.png";
}

export function formatWpPostDate(value?: string): string {
  if (!value) return "دانشنامه شیفتر یدک";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "دانشنامه شیفتر یدک";
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}
