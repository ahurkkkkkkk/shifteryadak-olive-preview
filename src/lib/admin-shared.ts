// Author: @mabae / ahura
export type AdminRole = "super_admin" | "sub_admin";

export interface AdminSectionMeta {
  key: string;
  title: string;
  path: string;
  group: string;
  description: string;
}

export const ALL_ADMIN_SECTIONS: AdminSectionMeta[] = [
  { key: "dashboard", title: "پیشخوان و آمار کلی", path: "/admin", group: "عمومی", description: "مشاهده شاخص‌های کلیدی، نمودار فروش و اعلان‌ها" },
  { key: "products", title: "محصولات و سازگاری", path: "/admin/products", group: "فروشگاه", description: "مدیریت ۱۰٬۲۶۴ قطعه، قیمت‌ها و سازگاری مدل موتور" },
  { key: "catalog-taxonomy", title: "دسته‌ها و برندها", path: "/admin/catalog-taxonomy", group: "فروشگاه", description: "مدیریت دسته‌بندی‌ها، سازندگان و نامک‌های سئو" },
  { key: "orders", title: "سفارش‌ها و استردادها", path: "/admin/orders", group: "فروشگاه", description: "مدیریت سفارش‌های ثبت‌شده، وضعیت ارسال و فاکتورها" },
  { key: "customers", title: "مشتریان و نقش‌ها", path: "/admin/customers", group: "فروشگاه", description: "مدیریت کاربران، شماره‌های موبایل و باشگاه مشتریان" },
  { key: "shipping", title: "حمل و نقل", path: "/admin/shipping", group: "فروشگاه", description: "تنظیم روش‌های ارسال پیشتاز، تیپاکس و پیک موتوری" },
  { key: "tapin", title: "تاپین (ارسال و رهگیری)", path: "/admin/tapin", group: "فروشگاه", description: "ثبت مرسوله، لیبل و فاکتور پستی، کیف پول و رهگیری تاپین" },
  { key: "promotions", title: "تخفیف‌ها و کوپن‌ها", path: "/admin/promotions", group: "فروشگاه", description: "ایجاد و بررسی کدهای تخفیف و جشنواره‌ها" },
  { key: "payments", title: "درگاه‌های پرداخت", path: "/admin/payments", group: "مالی", description: "تنظیمات درگاه بانکی سامان (SEP) و باجت‌پی" },
  { key: "content", title: "برگه‌ها و نوشته‌ها", path: "/admin/content", group: "محتوا", description: "مدیریت صفحات متنی، مقالات مجله و راهنماها" },
  { key: "media", title: "کتابخانه رسانه", path: "/admin/media", group: "محتوا", description: "مدیریت تصاویر، بنرها و پیوست‌های کاتالوگ" },
  { key: "search", title: "جستجوی هوشمند", path: "/admin/search", group: "رشد و سئو", description: "تنظیمات الگوریتم جستجو، غلط‌گیر و مترادف‌ها" },
  { key: "seo", title: "سئو و تغییر مسیر", path: "/admin/seo", group: "رشد و سئو", description: "مدیریت متاتگ‌ها، ریدایرکت‌های ۳۰۱ و نقشه سایت" },
  { key: "analytics", title: "گزارش‌ها و سود", path: "/admin/analytics", group: "رشد و سئو", description: "تحلیل سودآوری، گزارش فروش روزانه و گردش کالا" },
  { key: "sms", title: "سامانه پیامک", path: "/admin/sms", group: "ارتباطات", description: "الگوهای پیامک OTP، وضعیت سفارش و اطلاعیه‌ها" },
  { key: "order-messages", title: "تنظیمات پویا متن ارسالی", path: "/admin/order-messages", group: "ارتباطات", description: "مدیریت قالب خودکار ایمیل و پیامک برای مرحله‌های سفارش" },
  { key: "imports", title: "درون‌ریزی اکسل", path: "/admin/imports", group: "ابزارها", description: "بارگذاری لیست قیمت تامین‌کنندگان و خروجی ترب" },
  { key: "plugins", title: "افزونه‌ها و ماژول‌ها", path: "/admin/plugins", group: "سامانه", description: "پیکربندی افزونه‌های سیستمی و یکپارچه‌سازها" },
  { key: "security", title: "امنیت و فایروال", path: "/admin/security", group: "سامانه", description: "گزارش تلاش‌های ورود، محدودیت نرخ و لیست مجاز" },
  { key: "performance", title: "کارایی و کش Redis", path: "/admin/performance", group: "سامانه", description: "پایش حافظه کش و بهینه‌سازی سرعت صفحات" },
  { key: "settings", title: "تنظیمات عمومی", path: "/admin/settings", group: "سامانه", description: "مشخصات فروشگاه، واحد پول و اطلاعات تماس" },
  { key: "site-health", title: "سلامت سامانه", path: "/admin/site-health", group: "سامانه", description: "پایش وضعیت دیتابیس، سوکت‌ها و سرویس‌های فعال" },
  { key: "backups", title: "پشتیبان‌گیری", path: "/admin/backups", group: "سامانه", description: "مدیریت فایل‌های بکاپ دیتابیس و کاتالوگ" },
];

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  isMainAdmin: boolean;
  passwordHash: string;
  salt: string;
  permissions: Record<string, boolean>;
  createdAt: string;
  lastLogin: string | null;
  isActive: boolean;
}

export interface AdminTokenPayload {
  userId: string;
  username: string;
  displayName: string;
  role: AdminRole;
  isMainAdmin: boolean;
  permissions: Record<string, boolean>;
  issuedAt: number;
  expiresAt: number;
}
