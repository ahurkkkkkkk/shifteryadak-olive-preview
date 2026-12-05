// Author: @mabae / ahura
﻿import data from "./info-pages.json";
import { encodeSlugPath } from "./seo-helpers";

export type InfoBlock =
  | { type: "prose"; html: string }
  | { type: "steps"; title?: string; items: { title: string; text: string }[] }
  | { type: "cards"; items: { title: string; text: string }[] }
  | { type: "notes"; items: string[] }
  | { type: "faq"; items: { q: string; a: string }[] }
  | {
      type: "rates";
      rows: (
        | ["free", string, number]
        | ["fixed", string, number, number]
      )[];
    };

export interface InfoPageData {
  title: string;
  eyebrow: string;
  heading: string;
  lead: string;
  blocks: InfoBlock[];
}

export type InfoPageKey =
  | "order-process"
  | "shipping"
  | "payment"
  | "returns"
  | "privacy"
  | "terms"
  | "faq"
  | "contact"
  | "about"
  | "newsroom";

export const WORDPRESS_PAGES = data as unknown as Record<string, InfoPageData>;

/** Canonical (original WordPress) slug for every page, so existing Google URLs keep working. */
export const INFO_PAGE_CANONICAL: Record<InfoPageKey, string> = {
  "order-process": "نحوه-ثبت-سفارش",
  shipping: "رویه-ارسال-سفارش",
  payment: "شیوه-های-پرداخت",
  returns: "رویه-های-بازگرداندن-کالا",
  privacy: "حریم-خصوصی",
  terms: "شرایط-استفاده",
  faq: "پاسخ-به-پرسش-های-متداول",
  contact: "تماس-با-شیفتر-یدک",
  about: "درباره-شیفتر-یدک",
  newsroom: "اتاق-خبر-شیفتر-یدک",
};

const ALIASES: Record<InfoPageKey, string[]> = {
  "order-process": ["نحوه-ثبت-سفارش"],
  shipping: ["رویه-ارسال-سفارش"],
  payment: ["شیوه-های-پرداخت", "شیوه‌های-پرداخت"],
  returns: ["رویه-های-بازگرداندن-کالا", "رویه‌های-بازگرداندن-کالا"],
  privacy: ["حریم-خصوصی"],
  terms: ["شرایط-استفاده"],
  faq: [
    "پاسخ-به-پرسش-های-متداول",
    "پاسخ-به-پرسش‌های-متداول",
    "faq",
  ],
  contact: ["تماس-با-شیفتر-یدک", "تماس-با-ما", "تماس-با-پارس-کالا"],
  about: ["درباره-شیفتر-یدک", "درباره-ما", "about-us"],
  newsroom: ["اتاق-خبر-شیفتر-یدک"],
};

export function normalizeInfoSlug(value: string): string {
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

export function resolveInfoPageKey(slug: string): InfoPageKey | null {
  const normalized = normalizeInfoSlug(slug);
  for (const key of Object.keys(ALIASES) as InfoPageKey[]) {
    if (ALIASES[key].some((alias) => normalizeInfoSlug(alias) === normalized)) {
      return key;
    }
  }
  return null;
}

export function infoPageHref(key: InfoPageKey): string {
  return `/${encodeSlugPath(INFO_PAGE_CANONICAL[key])}`;
}

export const INFO_PAGE_TITLES: Record<InfoPageKey, string> = {
  "order-process": "نحوه ثبت سفارش",
  shipping: "رویه ارسال سفارش",
  payment: "شیوه‌های پرداخت",
  returns: "رویه‌های بازگرداندن کالا",
  privacy: "حریم خصوصی",
  terms: "شرایط استفاده",
  faq: "پاسخ به پرسش‌های متداول",
  contact: "تماس با شیفتر یدک",
  about: "درباره شیفتر یدک",
  newsroom: "اتاق خبر شیفتر یدک",
};

export const STORE_CONTACT = {
  phone: "09129240735",
  phoneDisplay: "۰۹۱۲۹۲۴۰۷۳۵",
  email: "info@shifteryadak.ir",
  address:
    "تهران، میدان رازی (میدان گمرک سابق)، ایستگاه متروی مهدیه، پاساژ بهمن، طبقه منفی یک",
  whatsapp: "https://wa.me/989129240735",
  telegram: "https://t.me/shifter_yadak",
  instagram: "https://www.instagram.com/shifter_yadak/",
  eitaa: "https://eitaa.com/shifter_yadak",
  rubika: "https://rubika.ir/shifter_yadak",
  aparat: "https://aparat.com/shifter_yadak",
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d12965.624072523204!2d51.3981217!3d35.6670034!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e010bbe7ab39f%3A0x6e94094098eec566!2z2YHYsdmI2LTar9in2Ycg2YTZiNin2LLZhSDbjNiv2qnbjCDYtNuM2YHYqtixINuM2K_aqQ!5e0!3m2!1sfa!2s!4v1687729837642!5m2!1sfa!2s",
};
