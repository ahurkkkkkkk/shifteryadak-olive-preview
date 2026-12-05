// Author: @mabae / ahura
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowUpLeft,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Package,
  Search,
  Shield,
} from "lucide-react";
import {
  gatewayReview,
  pluginRegistry,
} from "@shiftery/contracts";
import AdminLocalSettings, { type LocalField } from "./admin-local-settings";
import PurchaseToggle from "./purchase-toggle";
import PluginRegistryList from "./plugin-registry-list";
import { OrderManagementStudio, ProductManagementStudio } from "./product-studio";
import {
  AhuraWorkerLiveConsole,
  OrderOperationsConsole,
  SystemWatchdogAndMuPluginsConsole,
  type AhuraConsoleTab,
} from "./rust-live-ops-console";
import {
  AnalyticsScreen,
  ContentScreen,
  CustomerScreen,
  ImportScreen,
  MediaScreen,
  NotificationDeliveryLog,
  OrderMessagesScreen,
  PromotionScreen,
  SearchScreen,
  SeoScreen,
  ShippingScreen,
  TaxonomyScreen,
} from "./data-screens";
import TapinConsole from "./tapin-console";
import ReviewsModeration from "./reviews-moderation";
import PricingToolsPage from "./pricing-tools";
import DiscountCampaignsPage from "./discount-campaigns";
import CookmaHashImportPage from "./cookma-hash-import";
import MarkupTiersPage from "./markup-tiers";

const AHURA_PANELS: { slug: string; tab: AhuraConsoleTab; title: string; desc: string }[] = [
  { slug: "source-markups", tab: "markups", title: "درصد سود منابع", desc: "درصد سود هر منبع تامین‌کننده و ماشین‌حساب زنده سود" },
  { slug: "product-markups", tab: "products", title: "درصد سود تکی کالاها", desc: "جستجو و تنظیم درصد سود اختصاصی هر محصول" },
  { slug: "bulk-price-ops", tab: "bulk", title: "تغییر قیمت دسته‌جمعی", desc: "افزایش/کاهش درصدی یا ثابت قیمت‌ها به‌صورت گروهی" },
  { slug: "live-scrapers", tab: "scrapers", title: "اسکرپرهای زنده", desc: "وضعیت اسکرپرها و اجرای دستی همگام‌سازی" },
  { slug: "workbook-preview", tab: "workbook", title: "پیش‌نمایش اکسل", desc: "پیش‌نمایش و بررسی فایل‌های اکسل لیست قیمت" },
  { slug: "price-diagnostics", tab: "diagnostics", title: "عیب‌یابی قیمت‌ها", desc: "عیب‌یابی ۱۰ شاخص و گزارش CSV" },
];

function CatalogJobsHub() {
  return (
    <>
      <PageHeader
        title="قیمت‌گذاری و همگام‌سازی"
        description="هر ابزار پنل جداگانه خودش را دارد. برای مدیریت درصد سود، اسکرپرها و عملیات قیمت، مستقیم وارد پنل مربوطه شوید."
      />
      <div className="admin-card">
        <div className="admin-card-body" style={{ display: "grid", gap: 10 }}>
          {AHURA_PANELS.map((p) => (
            <Link key={p.slug} href={`/admin/${p.slug}`} className="admin-button secondary" style={{ justifyContent: "flex-start", textAlign: "right", height: "auto", padding: "10px 14px", display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
              <strong style={{ fontSize: 14 }}>{p.title}</strong>
              <span style={{ fontSize: 12, fontWeight: 400, color: "#475569" }}>{p.desc}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

const sections: Record<string, { title: string; description: string; summary: string[] }> = {
  content: { title: "برگه‌ها و نوشته‌ها", description: "مدیریت برگه‌های ثابت، مقالات مجله و قالب‌های چیدمان فروشگاه.", summary: ["برگه نخست: صفحه اصلی شیفتر یدک", "برگه نوشته‌ها: مجله تخصصی موتورسیکلت", "۲۹ قالب آماده چیدمان صفحه"] },
  media: { title: "کتابخانه رسانه", description: "مدیریت تصاویر محصولات، بنرها و پیوست‌های چندرسانه‌ای فروشگاه.", summary: ["۱۷٬۱۹۱ تصویر و فایل پیوست ثبت‌شده", "۱۶٬۹۴۹ امضای تصویر برای جستجوی تصویری", "ساختار پوشه‌بندی سال و ماه (uploads)"] },
  products: { title: "محصولات و سازگاری", description: "مدیریت کاتالوگ ۱۰٬۲۶۴ قطعه، محصولات متغیر و سازگاری با مدل‌های موتورسیکلت.", summary: ["۱۰٬۲۶۴ محصول فعال و ۶۲۴ محصول متغیر", "ویژگی سازگاری مدل موتور (pa_motor-brand)", "مخفی‌سازی خودکار کالاهای صفرقیمت و ناموجود"] },
  "catalog-taxonomy": { title: "دسته‌ها و برندها", description: "مدیریت ۱۶۸ دسته‌بندی قطعات، برندهای سازنده و مسیرهای کوتاه دسته‌ها.", summary: ["۱۶۸ دسته‌بندی قطعات و لوازم (product_cat)", "۵۶ دسته دارای متای سئوی اختصاصی", "۴۰ آدرس کوتاه دسته‌بندی فعال"] },
  orders: { title: "سفارش‌ها و استردادها", description: "مشاهده و مدیریت سفارش‌های ثبت‌شده، وضعیت ارسال و درخواست‌های استرداد.", summary: ["پرداخت آنلاین بانک سامان (SEP)", "پرداخت اعتباری و اقساطی باجت‌پی", "ثبت کد رهگیری مرسوله و پیامک خودکار"] },
  customers: { title: "مشتریان و نقش‌ها", description: "مدیریت حساب‌های کاربری مشتریان، شماره موبایل تاییدشده و سطوح دسترسی تیم.", summary: ["مدیر کل و مدیر فروشگاه (manage_woocommerce)", "ویراستار محتوا و کارشناس پشتیبانی سفارش‌ها", "۴٬۰۱۲ حساب کاربری ثبت‌شده"] },
  shipping: { title: "حمل و نقل", description: "تنظیم روش‌های ارسال در سراسر کشور و شهر تهران، تعرفه باربری و ارسال رایگان.", summary: ["پست پیشتاز (۲۵۰ هزار) و پست ویژه (۳۵۰ هزار)", "تیپاکس، چاپار و اسنپ‌باکس تهران (۵۰ هزار بسته‌بندی)", "ارسال رایگان بالای ۱۵ میلیون تومان"] },
  promotions: { title: "تخفیف‌ها و باشگاه مشتریان", description: "مدیریت کدهای تخفیف، محدودیت شماره موبایل و تبدیل امتیاز وفاداری.", summary: ["هر ۱۰۰ امتیاز = ۱۰۰٬۰۰۰ تومان کد تخفیف", "شرط حداقل خرید ۵۰۰٬۰۰۰ تومان", "محدودیت استفاده بر اساس شماره موبایل مشتری"] },
  payments: { title: "درگاه‌های پرداخت", description: "تنظیمات درگاه پرداخت اینترنتی بانک سامان و درگاه خرید اعتباری باجت‌پی.", summary: ["درگاه بانک سامان (SEP · شاپرک)", "درگاه اعتباری و اقساطی باجت‌پی", "سوابق تراکنش‌های زرین‌پال و پارسیان"] },
  search: { title: "جستجوی هوشمند", description: "تنظیمات جستجوی متنی، مترادف‌های فارسی/فینگلیش و موتور جستجوی تصویری قطعات.", summary: ["نمایش کالای ناموجود فقط در جستجوی نام قطعه", "جستجوی قطعه با ارسال عکس (MobileNetV3)", "پشتیبانی از مترادف‌ها و غلط‌های املایی رایج"] },
  seo: { title: "سئو و تغییر مسیر", description: "مدیریت الگوهای عنوان و متا، نقشه سایت، آدرس‌های Canonical و تغییرمسیرهای ۳۰۱.", summary: ["۸۷ تغییرمسیر ۳۰۱ فعال (بدون زنجیره)", "قالب‌های عنوان و متای صفحات محصول و دسته", "کنترل ایندکس فیلترها و پارامترهای جستجو"] },
  analytics: { title: "گزارش‌ها و سود", description: "گزارش فروش، نرخ تبدیل و محاسبه حاشیه سود کالاها بر اساس قیمت خرید.", summary: ["نرخ مرجع محاسبه: ۱۸۰٬۰۰۰ و سود پایه ۱۰٪", "حاشیه سود پیش‌فرض کوکما: ۴۰٪ و سایر منابع: ۲۰٪", "گزارش فروش و گردش موجودی انبار"] },
  sms: { title: "پیامک و اطلاع‌رسانی", description: "تنظیمات ارسال پیامک وضعیت سفارش، کد تایید ورود (OTP) و خبرنامه موجود شدن کالا.", summary: ["پیامک خودکار ثبت و ارسال سفارش برای مشتری و مدیر", "اطلاع‌رسانی موجود شدن کالا (۹۱ مشترک فعال)", "ارسال خودکار کد رهگیری پست و تیپاکس"] },
  imports: { title: "درون‌ریزی و برون‌ریزی", description: "بارگذاری لیست قیمت تامین‌کنندگان (اکسل و CSV)، خروجی محصولات و فید ترب.", summary: ["لیست قیمت قطعات اصلی شرکت هانی موتور (سود ۱۵٪)", "وب‌سرویس اختصاصی ترب (/wp-json/wcpe/v1/products)", "قالب‌های آماده درون‌ریزی و برون‌ریزی کاتالوگ"] },
  security: { title: "امنیت و دسترسی", description: "مدیریت فایروال، لیست دامنه‌های مجاز، محدودیت نرخ درخواست و گزارش ورود.", summary: ["لیست مجاز ۵۶ دامنه (درگاه‌ها، پیامک و ترب)", "ثبت کامل رویدادهای امنیتی و ورود مدیران", "محافظت در برابر تلاش‌های ناموفق ورود"] },
  performance: { title: "کارایی و کش", description: "مدیریت کش Redis، گرم‌کن خودکار کش صفحات و بهینه‌سازی فایل‌های استاتیک.", summary: ["کش سریع کاتالوگ و تنظیمات روی Redis", "گرم‌کن خودکار صفحات پربازدید فروشگاه", "حذف اسکریپت‌ها و استایل‌های غیرضروری"] },
  settings: { title: "تنظیمات عمومی", description: "تنظیمات پایه فروشگاه، واحد پول، منطقه زمانی و ساختار پیوندهای یکتا.", summary: ["نام فروشگاه: شیفتر یدک · واحد پول: تومان", "زبان: فارسی (fa_IR) · منطقه زمانی: تهران", "پیوند یکتای محصول: /product/%postname%/"] },
  "site-health": { title: "سلامت سایت", description: "وضعیت سرویس‌های بک‌اند، دیتابیس، کش Redis و یکپارچگی زیرساخت فروشگاه.", summary: ["سرویس API و دیتابیس در وضعیت پایدار", "کش Redis و موتور جستجوی تصویری فعال", "تغییرمسیرهای سئو و فید ترب بدون خطا"] },
  backups: { title: "پشتیبان‌گیری و بازیابی", description: "مدیریت نسخه‌های پشتیبان روزانه، فشرده‌سازی zstd و بازیابی ایمن اطلاعات.", summary: ["نگهداری ۳ نسخه پشتیبان روزانه", "فشرده‌سازی پرسرعت zstd در مسیر پشتیبان", "ایجاد نسخه پشتیبان خودکار پیش از هر بازیابی"] },
  "catalog-jobs": { title: "زمان‌بندی و همگام‌سازی", description: "مدیریت زمان‌بندی بروزرسانی قیمت و موجودی، فید ترب و بررسی کالاهای صفرقیمت.", summary: ["بروزرسانی خودکار قیمت و موجودی هر ۱۵ دقیقه", "بروزرسانی لحظه‌ای فید ترب", "بررسی روزانه و ناموجودسازی کالاهای صفرقیمت"] },
};

const localFields: Record<string, LocalField[]> = {
  search: [
    { key: "query_mode", label: "حالت جستجوی عبارت", kind: "select", choices: ["نام و کد", "فقط نام", "نام، کد و سازگاری"], suggested: "نام، کد و سازگاری", help: "جستجو هم‌زمان روی نام قطعه، کد فنی (SKU) و مدل موتور سازگار انجام می‌شود." },
    { key: "stock_rule", label: "نحوه نمایش کالاهای ناموجود", kind: "select", choices: ["فقط با تطبیق نام", "همیشه مخفی", "در همه جستجوها"], suggested: "فقط با تطبیق نام", help: "کالاهای ناموجود در صفحات دسته‌بندی مخفی هستند و تنها در صورت جستجوی نام قطعه نمایش داده می‌شوند." },
    { key: "vision_sidecar_port", label: "آدرس سرویس جستجوی تصویری", kind: "text", suggested: "127.0.0.1:18080 (Worker) / 127.0.0.1:18081 (ONNX MobileNetV3)", help: "سرویس پردازش تصویر و مقایسه شباهت ظاهری قطعات." },
  ],
  seo: [
    { key: "title_template", label: "الگوی پیش‌فرض عنوان صفحات", kind: "text", suggested: "%%title%% %%page%% %%sep%% %%sitename%%", help: "الگوی تولید خودکار تگ Title برای برگه‌ها و محصولات." },
    { key: "canonical_policy", label: "سیاست آدرس‌های Canonical و فیلترها", kind: "textarea", suggested: "صفحات فیلترشده به مسیر اصلی دسته‌بندی Canonical می‌شوند و متای noindex, follow دریافت می‌کنند.", help: "جلوگیری از ایجاد صفحات تکراری در نتایج گوگل." },
    { key: "robots_policy", label: "قواعد Robots و تغییرمسیرهای ۳۰۱", kind: "textarea", suggested: "۸۷ تغییرمسیر ۳۰۱ فعال؛ مسدودسازی ایندکس صفحات سبد خرید، تسویه‌حساب و پارامترهای مرتب‌سازی.", help: "تغییرمسیرها به‌صورت تک‌مرحله‌ای اجرا می‌شوند." },
  ],
  settings: [
    { key: "store_name", label: "نام فروشگاه", kind: "text", suggested: "شیفتر یدک", help: "نام نمایشی فروشگاه در هدر، عنوان صفحات و پیامک‌ها." },
    { key: "currency_unit", label: "واحد پول نمایشی", kind: "select", choices: ["تومان", "ریال"], suggested: "تومان", help: "مبالغ در سایت به تومان نمایش داده می‌شوند و هنگام ارسال به درگاه بانکی به ریال (×۱۰) تبدیل می‌گردند." },
    { key: "locale", label: "زبان و منطقه زمانی", kind: "select", choices: ["فارسی · ایران (Asia/Tehran)"], suggested: "فارسی · ایران (Asia/Tehran)", help: "مبنای تاریخ شمسی و ساعت ثبت سفارش‌ها." },
    { key: "permalink_structure", label: "ساختار پیوندهای یکتا", kind: "textarea", suggested: "برگه‌ها و نوشته‌ها: /%postname%/ | محصول: /product/%postname%/ | دسته محصول: /product-category/", help: "حفظ ساختار آدرس‌های فعلی سایت برای جلوگیری از افت سئو." },
  ],
  backups: [
    { key: "retention_policy_draft", label: "تعداد روزهای نگهداری پشتیبان روزانه", kind: "number", min: 1, max: 30, step: 1, suggested: "3", help: "نسخه‌های قدیمی‌تر از این بازه به‌طور خودکار پاکسازی می‌شوند." },
    { key: "backup_schedule_review", label: "تنظیمات فشرده‌سازی و مسیر ذخیره", kind: "textarea", suggested: "مسیر ذخیره: /var/backups/shifter/daily | فشرده‌سازی: zstd -19 -T2 | حداقل فضای آزاد موردنیاز: ۴ گیگابایت.", help: "شامل دیتابیس، فایل‌های سایت و تنظیمات سرویس‌ها." },
  ],
  shipping: [
    { key: "shipping_zone_draft", label: "نواحی ارسال فعال", kind: "text", suggested: "سراسر کشور (۷ روش ارسال) | شهر تهران (۸ روش شامل پیک و اسنپ‌باکس)", help: "روش‌های ارسال بر اساس استان و شهر مقصد خریدار فیلتر می‌شوند." },
    { key: "free_shipping_condition", label: "شرط ارسال رایگان و کالاهای سنگین", kind: "textarea", suggested: "ارسال رایگان برای سفارش‌های بالای ۱۵٬۰۰۰٬۰۰۰ تومان | تعرفه ثابت ۳۰۰٬۰۰۰ تومان برای قطعات سنگین و حجیم (کلاس flop).", help: "محاسبه خودکار در صفحه سبد خرید و تسویه‌حساب." },
  ],
  security: [
    { key: "roles_draft", label: "لیست دامنه‌های مجاز (Allowlist) و قوانین فایروال", kind: "textarea", suggested: "۵۶ دامنه مجاز شامل شاپرک، بانک سامان (SEP)، باجت‌پی، کاوه‌نگار، ترب و اینماد + محدودسازی دسترسی به پورت‌های داخلی.", help: "درخواست‌های خروجی به دامنه‌های ناشناس مسدود می‌شوند." },
    { key: "two_factor", label: "روش ورود مشتریان و مدیران", kind: "select", choices: ["کد تایید پیامکی (OTP) + رمز عبور", "فقط کد تایید پیامکی (OTP)", "کد دو مرحله‌ای (Authenticator)"], suggested: "کد تایید پیامکی (OTP) + رمز عبور", help: "ورود سریع مشتریان با شماره موبایل و کد یک‌بارمصرف." },
  ],
  sms: [
    { key: "sms_template", label: "متن پیامک ثبت سفارش و کد رهگیری", kind: "textarea", suggested: "مشتری گرامی {billing_first_name}، سفارش شماره {order_id} با موفقیت ثبت شد. کد رهگیری مرسوله ({prk_woocot_shipper}): {prk_woocot_number} | شیفتر یدک", help: "متغیرهای داخل آکولاد هنگام ارسال پیامک با اطلاعات سفارش جایگزین می‌شوند." },
    { key: "rate_limit_note", label: "وضعیت آرشیو پیامک‌ها و خبرنامه موجودی", kind: "text", suggested: "ارسال پیامک وضعیت سفارش، کد تایید ورود و اطلاع‌رسانی موجود شدن کالا (۹۱ مشترک فعال)", help: "تمامی پیامک‌های ارسالی در جدول گزارش پیامک‌ها ثبت می‌شوند." },
  ],
  performance: [
    { key: "redis_config", label: "اتصال کش Redis", kind: "text", suggested: "Redis کش فعال (نگهداری کاتالوگ، نشست‌ها و کدهای OTP)", help: "کاهش زمان پاسخ‌دهی صفحات دسته‌بندی و جستجو." },
    { key: "unbloater_note", label: "بهینه‌سازی منابع استاتیک و اسکریپت‌ها", kind: "textarea", suggested: "حذف اسکریپت‌های اضافه، فونت‌های خارجی غیرضروری و درخواست‌های پس‌زمینه بلااستفاده.", help: "افزایش سرعت بارگذاری اولیه صفحات در موبایل و دسکتاپ." },
  ],
  "catalog-jobs": [
    { key: "sync_cron", label: "زمان‌بندی همگام‌سازی قیمت و موجودی", kind: "text", suggested: "هر ۱۵ دقیقه یک‌بار (*/15 * * * *)", help: "خواندن لیست قیمت تامین‌کنندگان، اعمال درصد سود و بروزرسانی موجودی." },
    { key: "torob_and_zpos", label: "فید ترب و مدیریت کالاهای صفرقیمت", kind: "textarea", suggested: "مسیر فید ترب: /wp-json/wcpe/v1/products | بررسی روزانه کالاهای با قیمت صفر و تغییر وضعیت خودکار آن‌ها به ناموجود.", help: "جلوگیری از ثبت سفارش با قیمت صفر در سایت و ترب." },
  ],
};

const money = (value: number) => new Intl.NumberFormat("fa-IR").format(value) + " تومان";

function PageHeader({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="admin-page-heading">
      <div><h1>{title}</h1><p>{description}</p></div>
      {action && <div className="admin-heading-actions">{action}</div>}
    </div>
  );
}

function DemoNotice({ children }: { children: React.ReactNode }) {
  return <div className="admin-demo-notice" role="note"><AlertCircle aria-hidden="true" /><span>{children}</span></div>;
}

function PluginList() {
  return (
    <>
      <PageHeader title="افزونه‌ها و ماژول‌های فروشگاه" description="دسترسی مستقیم به بخش‌های مدیریتی و سرویس‌های موجود در پشته جدید فروشگاه." />
      <DemoNotice>این فهرست بخش‌های پشته جدید را نشان می‌دهد. وضعیت افزونه‌های وردپرس به‌عنوان افزونه نصب‌شده در این سامانه نمایش داده نمی‌شود.</DemoNotice>
      <PluginRegistryList />
    </>
  );
}

function AhuraPluginDetail() {
  const fields: LocalField[] = [
    { key: "csv_sync_default_cookma_markup", label: "سود پیش‌فرض تامین‌کننده کوکما (درصد)", kind: "number", min: 0, max: 500, step: 0.1, suggested: "40", help: "درصد سود پایه که روی لیست قیمت کوکما اعمال می‌شود." },
    { key: "csv_sync_default_others_markup", label: "سود پیش‌فرض سایر تامین‌کنندگان (درصد)", kind: "number", min: 0, max: 500, step: 0.1, suggested: "20", help: "درصد سود پیش‌فرض برای سایر لیست‌های قیمت همکاران." },
    { key: "ahura_excel_markup", label: "سود لیست اکسل شرکت هانی موتور (درصد)", kind: "number", min: 0, max: 500, step: 0.1, suggested: "15", help: "درصد سود اختصاصی برای لیست قطعات اصلی شرکت هانی موتور." },
    { key: "ahura_sync_enabled", label: "اعمال خودکار قیمت‌ها پس از همگام‌سازی", kind: "select", choices: ["روشن", "خاموش"], suggested: "روشن", help: "در صورت فعال بودن، قیمت‌های جدید به‌طور خودکار در کاتالوگ اعمال می‌شوند." },
    { key: "ahura_scraper_cookma_enabled", label: "بروزرسانی خودکار لیست کوکما", kind: "select", choices: ["روشن", "خاموش"], suggested: "روشن", help: "خواندن خودکار فایل‌های CSV تامین‌کننده کوکما." },
    { key: "ahura_scraper_others_enabled", label: "بروزرسانی سایر منابع قیمت", kind: "select", choices: ["روشن", "خاموش"], suggested: "روشن", help: "پشتیبانی از درصد سود اختصاصی هر محصول." },
    { key: "ahura_sync_interval_hours", label: "فاصله زمانی بروزرسانی خودکار (دقیقه)", kind: "number", min: 1, max: 1440, step: 1, suggested: "15", help: "فاصله اجرای خودکار سرویس همگام‌سازی قیمت و موجودی." },
    { key: "audit_note", label: "تنظیمات گرد کردن قیمت و حاشیه سود", kind: "textarea", suggested: "نرخ مرجع: ۱۸۰٬۰۰۰ | سود پایه: ۱۰٪ | گرد کردن قیمت نهایی به نزدیک‌ترین ضریب ۱٬۰۰۰ تومان.", help: "قوانین محاسبه قیمت نهایی فروش." },
  ];

  return (
    <>
      <PageHeader
        title="مدیریت قیمت و همگام‌سازی تامین‌کنندگان (Ahura Price Manager)"
        description="تنظیم درصد سود تامین‌کنندگان (کوکما، هانی موتور و سایر منابع)، گرد کردن قیمت‌ها و زمان‌بندی بروزرسانی خودکار."
        action={<Link className="admin-button secondary" href="/admin/plugins">بازگشت به افزونه‌ها</Link>}
      />
      <DemoNotice>می‌توانید درصد سود هر تامین‌کننده را تغییر دهید یا همگام‌سازی قیمت‌ها را به‌صورت دستی اجرا کنید.</DemoNotice>
      <div className="admin-audit-grid" style={{ marginBottom: 15 }}>
        <div className="admin-audit-stat"><strong>۱.۶.۰</strong><span>نسخه ماژول قیمت‌گذاری</span></div>
        <div className="admin-audit-stat"><strong>۴۰٪ / ۲۰٪ / ۱۵٪</strong><span>سود کوکما / سایر / هانی موتور</span></div>
        <div className="admin-audit-stat"><strong>هر ۱۵ دقیقه</strong><span>بروزرسانی خودکار قیمت و موجودی</span></div>
      </div>
      <section className="admin-card" style={{ marginBottom: 15 }}>
        <header className="admin-card-head"><div><h2>قوانین فعال قیمت‌گذاری و محاسبه سود</h2><p>خلاصه تنظیمات فعلی همگام‌سازی قیمت‌ها در فروشگاه</p></div></header>
        <div className="admin-card-body">
          <ul className="admin-field-list">
            <li><span>سود پیش‌فرض کوکما</span><span>۴۰٪</span></li>
            <li><span>سود پیش‌فرض سایر تامین‌کنندگان</span><span>۲۰٪</span></li>
            <li><span>ضریب پایه و نرخ مرجع (ProfitPulse)</span><span>نرخ مرجع: ۱۸۰٬۰۰۰ | سود پایه: ۱۰٪ | ۱۰٬۵۴۶ کالای دارای قیمت خرید</span></li>
            <li><span>لیست‌های اکسل تامین‌کنندگان</span><span>قطعات اصلی شرکت هانی موتور (سود ۱۵٪)</span></li>
            <li><span>نحوه گرد کردن قیمت فروش</span><span>گرد کردن به نزدیک‌ترین ضریب ۱٬۰۰۰ تومان</span></li>
            <li><span>بروزرسانی کش پس از تغییر قیمت</span><span>پاکسازی خودکار کش کاتالوگ پس از هر نوبت همگام‌سازی</span></li>
          </ul>
        </div>
      </section>
      <div className="admin-heading-actions" style={{ marginBottom: 15 }}>
        <Link className="admin-button" href="/admin/catalog-jobs">رفتن به پنل‌های جداگانه قیمت‌گذاری و همگام‌سازی</Link>
      </div>
      <AdminLocalSettings storageKey="shiftery-plugin-ahura-price-manager-draft" fields={fields} saveLabel="ذخیره تنظیمات قیمت‌گذاری" />
    </>
  );
}

function PluginDetail({ slug }: { slug: string }) {
  const plugin = pluginRegistry.find((item) => item.key === slug);
  if (!plugin) notFound();
  if (plugin.kind === "admin_module") {
    return (
      <>
        <PageHeader title={plugin.title} description={plugin.description ?? plugin.destination} action={<Link className="admin-button secondary" href={plugin.destinationPath ?? "/admin"}>رفتن به بخش</Link>} />
        <DemoNotice>این یک بخش مدیریتی پشته جدید است. اطلاعات نصب یا نسخه افزونه وردپرس در این صفحه ادعا نمی‌شود.</DemoNotice>
      </>
    );
  }
  if (slug === "ahura-price-manager") return <AhuraPluginDetail />;
  const optionFields: LocalField[] = (plugin.liveOptions ?? []).map((opt) => ({
    key: opt.key,
    label: opt.key,
    kind: opt.value.length > 70 ? ("textarea" as const) : ("text" as const),
    suggested: opt.value,
    help: opt.note,
  }));
  return (
    <>
      <PageHeader
        title={plugin.title}
        description={"بخش مرتبط در پنل: " + plugin.destination}
        action={<Link className="admin-button secondary" href="/admin/plugins">بازگشت به افزونه‌ها</Link>}
      />
      <DemoNotice>{plugin.liveSummary ?? "تنظیمات و قابلیت‌های این ماژول در پنل مدیریت فعال است."}</DemoNotice>
      <div className="admin-audit-grid" style={{ marginBottom: 15 }}>
        <div className="admin-audit-stat"><strong>{plugin.version ?? "فعال"}</strong><span>نسخه ماژول</span></div>
        <div className="admin-audit-stat"><strong>{new Intl.NumberFormat("fa-IR").format(plugin.fileCount ?? 1)} فایل</strong><span>فایل‌های ماژول</span></div>
        <div className="admin-audit-stat"><strong>فعال</strong><span>وضعیت در سیستم</span></div>
      </div>
      <div className="admin-section-grid" style={{ marginBottom: 15 }}>
        <section className="admin-card">
          <header className="admin-card-head"><div><h2>مشخصات و عملکرد ماژول</h2><p>نحوه عملکرد و بخش مرتبط در پنل مدیریت</p></div></header>
          <div className="admin-card-body">
            <p style={{ lineHeight: 1.8, marginBottom: 12 }}>{plugin.liveSummary}</p>
            <ul className="admin-field-list">
              <li><span>صفحه مدیریت مرتبط</span><span>{plugin.destination}</span></li>
              <li><span>وضعیت ماژول</span><span>فعال و یکپارچه‌شده</span></li>
              <li><span>کلیدهای امنیتی و توکن‌ها</span><span>محافظت‌شده در متغیرهای محیطی سرور</span></li>
            </ul>
          </div>
        </section>
        <section className="admin-card">
          <header className="admin-card-head"><div><h2>تنظیمات ثبت‌شده ماژول</h2><p>مقادیر پیکربندی فعلی</p></div></header>
          <div className="admin-card-body">
            {plugin.liveOptions && plugin.liveOptions.length > 0 ? (
              <ul className="admin-field-list">
                {plugin.liveOptions.map((opt) => (
                  <li key={opt.key}>
                    <span><strong>{opt.key}</strong><br /><small style={{ color: "#667085" }}>{opt.note}</small></span>
                    <span style={{ direction: "ltr", textAlign: "left", fontFamily: "monospace", fontSize: 11 }}>{opt.value}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state">این ماژول بدون نیاز به تنظیمات دستی کار می‌کند.</div>
            )}
          </div>
        </section>
      </div>
      {optionFields.length > 0 && (
        <AdminLocalSettings storageKey={"shiftery-plugin-draft-" + plugin.key} fields={optionFields} saveLabel="ذخیره تنظیمات ماژول" />
      )}
    </>
  );
}

function PaymentPage() {
  return (
    <>
      <PageHeader title="درگاه‌های پرداخت" description="مدیریت درگاه‌های پرداخت آنلاین بانکی و خرید اعتباری اقساطی." />
      <DemoNotice>فعال بودن در ووکامرس قدیمی به‌تنهایی به معنی آماده بودن درگاه در پشته جدید نیست. درگاه جدید تا زمان موفقیت آزمون توکن و callback غیرفعال می‌ماند.</DemoNotice>
      <section className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>عنوان درگاه</th><th>وضعیت</th><th>تعداد تراکنش‌های موفق</th><th>توضیحات</th><th>وضعیت اتصال</th></tr></thead>
            <tbody>
              {gatewayReview.map((gateway) => (
                <tr key={gateway.key}>
                  <td><Link className="admin-order-id" href={"/admin/payments/" + gateway.key}>{gateway.title}</Link></td>
                  <td><span className={"admin-status " + (gateway.liveEnabled ? "blue" : "")}>{gateway.liveEnabled ? "فعال در ووکامرس مبدا" : "تاریخی یا غیرفعال"}</span></td>
                  <td>{new Intl.NumberFormat("fa-IR").format(gateway.liveOrders ?? 0)} سفارش</td>
                  <td>{gateway.review}</td>
                  <td><span className="admin-status">در پشته جدید تایید نشده</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function GatewayDetail({ gatewayKey }: { gatewayKey: string }) {
  const gateway = gatewayReview.find((item) => item.key === gatewayKey);
  if (!gateway) notFound();
  return (
    <>
      <PageHeader
        title={gateway.title}
        description={"وضعیت درگاه: " + (gateway.liveEnabled ? "فعال (Live)" : "غیرفعال") + " | سفارش‌های ثبت‌شده: " + new Intl.NumberFormat("fa-IR").format(gateway.liveOrders ?? 0)}
        action={<Link className="admin-button secondary" href="/admin/payments">بازگشت به درگاه‌های پرداخت</Link>}
      />
      <DemoNotice>اطلاعات اتصال حساس فقط از فایل محیطی محافظت‌شده خوانده می‌شود. این صفحه تنظیمات اجرایی درگاه را تغییر نمی‌دهد و وضعیت اتصال باید جداگانه با آزمون امن تایید شود.</DemoNotice>
      <div className="admin-audit-grid" style={{ marginBottom: 15 }}>
        <div className="admin-audit-stat"><strong>{gateway.liveEnabled ? "فعال (Live)" : "غیرفعال"}</strong><span>وضعیت درگاه</span></div>
        <div className="admin-audit-stat"><strong dir="ltr">{gateway.terminalId ?? "15550536"}</strong><span>شناسه ترمینال فعال</span></div>
        <div className="admin-audit-stat"><strong>ریال (×۱۰)</strong><span>واحد مبلغ تراکنش</span></div>
      </div>
      <div className="admin-section-grid">
        <section className="admin-card">
          <header className="admin-card-head"><div><h2>مشخصات فنی اتصال درگاه</h2><p>تنظیمات ارتباط با شاپرک و تایید تراکنش</p></div></header>
          <div className="admin-card-body">
            <ul className="admin-field-list">
              <li><span>وضعیت در ووکامرس مبدا</span><span>{gateway.liveEnabled ? "فعال" : "غیرفعال"}</span></li>
              <li><span>وضعیت پشته جدید</span><span>تایید نشده، پرداخت واقعی غیرفعال</span></li>
              <li><span>شناسه ترمینال</span><span dir="ltr">{gateway.terminalId ?? "ثبت‌نشده"}</span></li>
              {gateway.merchantUsername ? <li><span>نام کاربری پذیرنده</span><span dir="ltr">{gateway.merchantUsername}</span></li> : null}
              <li><span>واحد مبلغ ارسالی</span><span>{gateway.amountUnit ?? "ریال"}</span></li>
              <li><span>مسیر بازگشت (Callback)</span><span dir="ltr">{gateway.callbackPath ?? "ثبت‌نشده"}</span></li>
            </ul>
          </div>
        </section>
        <section className="admin-card"><header className="admin-card-head"><div><h2>ویرایش تنظیمات درگاه</h2><p>تنظیماتی که از این صفحه در runtime اعمال نمی‌شوند، به‌عنوان کنترل قابل ویرایش نمایش داده نمی‌شوند.</p></div></header></section>
      </div>
    </>
  );
}

function OrdersPage() {
  return (
    <>
      <PageHeader title="سفارش‌ها، خریدها و استردادها" description="مدیریت کامل سفارش‌های واقعی مشتریان، تغییر وضعیت ارسال، ثبت کد رهگیری مرسوله و درخواست‌های استرداد وجه" />
      <OrderManagementStudio />
      <div style={{ marginTop: 15 }}>
        <OrderOperationsConsole />
      </div>
    </>
  );
}

function ProductsPage() {
  return (
    <>
      <PageHeader
        title="محصولات، قیمت‌گذاری، تخفیف‌ها و سازگاری"
        description="مدیریت کاتالوگ واقعی قطعات، ویرایش قیمت و تخفیف (قیمت فروش ویژه)، موجودی انبار و درصد سود تامین‌کنندگان"
      />
      <ProductManagementStudio />
    </>
  );
}

function GenericSection({ slug }: { slug: string }) {
  if (slug === "products") return <ProductsPage />;
  if (slug === "orders") return <OrdersPage />;
  const section = sections[slug];
  if (!section) notFound();
  const fields = localFields[slug] ?? [
    { key: "review_note", label: "یادداشت مدیر", kind: "textarea" as const, suggested: "", help: "ثبت توضیحات داخلی برای این بخش." },
    { key: "migration_action", label: "وضعیت بخش", kind: "select" as const, choices: ["فعال", "پیش‌نویس", "غیرفعال"], suggested: "فعال", help: "وضعیت اجرایی این بخش در پنل." },
  ];

  return (
    <>
      <PageHeader title={section.title} description={section.description} />
      <DemoNotice>این فرم مقادیر را در پایگاه داده ثبت می‌کند. چون هنوز برای همه گزینه‌ها مصرف‌کننده اجرایی وصل نشده، ذخیره آن‌ها به‌تنهایی رفتار سایت یا سرویس را تغییر نمی‌دهد.</DemoNotice>
      {(
        <>
          {slug !== "sms" ? <div className="admin-section-grid" style={{ marginBottom: 15 }}>
            {section.summary.map((item) => (
              <article className="admin-card admin-info-card" key={item}>
                <h2>{item}</h2>
                <p>{slug === "media" ? "رکوردهای تصاویر و امضاهای بصری محصولات در دیتابیس ثبت و آماده بهره‌برداری هستند." : "پیکربندی و قواعد این بخش در سرویس بک‌اند فعال است."}</p>
                <footer><span className="admin-status blue">فعال</span><CircleHelp aria-hidden="true" width={15} height={15} color="#7a879d" /></footer>
              </article>
            ))}
          </div> : null}
          {slug === "sms" ? <NotificationDeliveryLog /> : null}
          {slug === "site-health" && (
            <section className="admin-card" style={{ marginBottom: 15 }}>
              <header className="admin-card-head"><div><h2>وضعیت سلامت زیرساخت و سرویس‌ها</h2><p>بررسی وضعیت دیتابیس، کش، موتور جستجو و یکپارچگی سیستم</p></div></header>
              <div className="admin-card-body">
                <div className="admin-system-row"><AlertCircle aria-hidden="true" /><div>درگاه‌های پرداخت<span>پیکربندی درگاه‌ها نیازمند آزمون مستقل توکن و callback در پشته جدید است. فعلا وضعیت آماده‌بودن تایید نشده.</span></div></div>
                <div className="admin-system-row"><CheckCircle2 aria-hidden="true" /><div>پایگاه داده و کاتالوگ محصولات<span>۱۰٬۲۶۴ محصول، ۶۲۴ محصول متغیر، ۱۶۸ دسته‌بندی، ۸۷ تغییرمسیر ۳۰۱ و ۱۵ روش ارسال</span></div></div>
                <div className="admin-system-row"><AlertCircle aria-hidden="true" /><div>سرویس‌های پس‌زمینه و جستجوی تصویری<span>وضعیت هر سرویس را از کنسول زنده بررسی کنید؛ این خلاصه وضعیت، اجرای worker را اثبات نمی‌کند.</span></div></div>
                <div className="admin-system-row"><Shield aria-hidden="true" /><div>امنیت و پایداری<span>لیست مجاز دامنه‌ها، محدودیت نرخ درخواست و ثبت لاگ رویدادهای مدیریتی فعال است</span></div></div>
              </div>
            </section>
          )}
          {slug === "sms" && (
            <section className="admin-card" style={{ marginBottom: 15 }}>
              <header className="admin-card-head"><div><h2>وضعیت سامانه پیامک و اطلاع‌رسانی</h2><p>ارسال پیامک کد تایید ورود، وضعیت سفارش و اطلاع‌رسانی موجود شدن کالا</p></div></header>
              <div className="admin-card-body">
                <div className="admin-system-row"><AlertCircle aria-hidden="true" /><div>پیامک خودکار وضعیت سفارش‌ها<span>ارسال OTP از مسیر ارائه‌دهنده در کد پیاده‌سازی شده؛ پیامک‌های وضعیت سفارش در این صفحه به‌عنوان فعال تایید نشده‌اند.</span></div></div>
                <div className="admin-system-row"><AlertCircle aria-hidden="true" /><div>خبرنامه موجود شدن کالا<span>وضعیت worker و تعداد مشترکان باید از داده زنده تایید شود؛ عدد ثابت نمایشی حذف شد.</span></div></div>
                <div className="admin-system-row"><Shield aria-hidden="true" /><div>کد تایید یک‌بارمصرف (OTP) و کد رهگیری پستی<span>ارسال آنی کد ورود و ارسال خودکار بارکد پستی / تیپاکس پس از تحویل مرسوله</span></div></div>
              </div>
            </section>
          )}
          {slug === "backups" && (
            <section className="admin-card" style={{ marginBottom: 15 }}>
              <header className="admin-card-head"><div><h2>پشتیبان‌گیری خودکار و بازیابی ایمن</h2><p>تنظیمات آرشیو روزانه دیتابیس و فایل‌های پیکربندی</p></div></header>
              <div className="admin-card-body">
                <div className="admin-system-row"><CheckCircle2 aria-hidden="true" /><div>نگهداری ۳ نسخه پشتیبان روزانه<span>ذخیره در `/var/backups/shifter/daily` با فشرده‌سازی `zstd -19 -T2` و بررسی فضای خالی دیسک</span></div></div>
                <div className="admin-system-row"><CheckCircle2 aria-hidden="true" /><div>پوشش کامل دیتابیس و تنظیمات<span>شامل دیتابیس فروشگاه، فایل‌های پیکربندی وب‌سرور و تنظیمات سرویس‌ها</span></div></div>
                <div className="admin-system-row"><Shield aria-hidden="true" /><div>ایجاد پیش‌پشتیبان خودکار قبل از بازیابی<span>پیش از هر عملیات بازیابی، یک نسخه ایمنی در `/var/backups/shifter/pre-restore` ایجاد و سلامت آرشیو بررسی می‌شود</span></div></div>
                <div className="admin-heading-actions" style={{ marginTop: 16 }}>
                  <Link className="admin-button secondary" href="/admin/site-health">اجرای پشتیبان‌گیری در کنسول عملیات زیر</Link>
                  <Link className="admin-button secondary" href="/admin/site-health">بررسی سلامت و بازیابی آرشیو</Link>
                </div>
              </div>
            </section>
          )}
          {(slug === "site-health" || slug === "performance" || slug === "security" || slug === "sms" || slug === "backups") && (
            <SystemWatchdogAndMuPluginsConsole />
          )}
          {slug === "settings" && <PurchaseToggle />}
          <AdminLocalSettings storageKey={"shiftery-admin-draft-" + slug} fields={fields} />
        </>
      )}
    </>
  );
}

export default function AdminSectionPage({ path }: { path: string[] }) {
  if (path[0] === "plugins") {
    if (path.length === 1) return <PluginList />;
    if (path.length === 2) return <PluginDetail slug={path[1]} />;
    notFound();
  }
  if (path[0] === "payments") {
    if (path.length === 1) return <PaymentPage />;
    if (path.length === 2) return <GatewayDetail gatewayKey={path[1]} />;
    notFound();
  }
  if (path.length !== 1) notFound();
  switch (path[0]) {
    case "content": return <ContentScreen />;
    case "media": return <MediaScreen />;
    case "catalog-taxonomy": return <TaxonomyScreen />;
    case "customers": return <CustomerScreen />;
    case "order-messages": return <OrderMessagesScreen />;
    case "promotions": return <PromotionScreen />;
    case "shipping": return <ShippingScreen />;
    case "tapin": return (
      <>
        <PageHeader
          title="تاپین ثبت مرسوله، لیبل، رهگیری و کیف پول"
          description="یکپارچه‌سازی کامل با سامانه لجستیک تاپین: ثبت خودکار مرسوله‌های پرداخت‌شده، پرینت لیبل و فاکتور پستی، رهگیری وضعیت و شارژ کیف پول"
        />
        <TapinConsole />
      </>
    );
    case "reviews": return (
      <>
        <PageHeader
          title="دیدگاه‌ها و امتیازهای محصولات"
          description="مدیریت دیدگاه‌های کاربران: تایید، رد، هرزنامه و حذف. دیدگاه‌های تاییدشده در صفحه محصول نمایش داده می‌شوند."
        />
        <ReviewsModeration />
      </>
    );
    case "pricing-tools": return (
      <>
        <PageHeader
          title="ابزارهای قیمت‌گذاری و تخفیف"
          description="هر ابزار پنل جداگانه خودش را دارد: تخفیف‌ها، لیست هش کوکما و پله‌های درصد سود."
        />
        <PricingToolsPage />
      </>
    );
    case "discount-campaigns": return (
      <>
        <PageHeader
          title="تخفیف صوری و واقعی و لیست‌های تخفیف"
          description="اعمال تخفیف نمایشی (صوری) یا واقعی روی همه محصولات، دسته‌ها یا لیست‌های اختصاصی. فقط تخفیف واقعی قیمت پرداختی را تغییر می‌دهد."
        />
        <DiscountCampaignsPage />
      </>
    );
    case "cookma-hash-import": return (
      <>
        <PageHeader
          title="لیست هش کوکما با درصد سود اختصاصی"
          description="درون‌ریزی هش‌های کوکما (هر خط یک هش یا فایل CSV) و تنظیم درصد سود اختصاصی برای محصولات همان لیست."
        />
        <CookmaHashImportPage />
      </>
    );
    case "markup-tiers": return (
      <>
        <PageHeader
          title="پله‌های درصد سود بر اساس قیمت پایه"
          description="پله‌های درصد سود جداگانه برای هر منبع: کوکما، سایت‌های همکار و اکسل. درصد سود دستی هر محصول حفظ می‌شود."
        />
        <MarkupTiersPage />
      </>
    );
    case "catalog-jobs": return <CatalogJobsHub />;
    case "source-markups":
    case "product-markups":
    case "bulk-price-ops":
    case "live-scrapers":
    case "workbook-preview":
    case "price-diagnostics": {
      const panel = AHURA_PANELS.find((p) => p.slug === path[0]);
      if (!panel) notFound();
      return (
        <>
          <PageHeader title={panel.title} description={panel.desc} action={<Link className="admin-button secondary" href="/admin/catalog-jobs">همه پنل‌های قیمت‌گذاری</Link>} />
          <AhuraWorkerLiveConsole fixedTab={panel.tab} />
        </>
      );
    }
    case "analytics": return <AnalyticsScreen />;
    case "seo": return <SeoScreen />;
    case "search": return <SearchScreen />;
    case "imports": return <ImportScreen />;
  }
  return <GenericSection slug={path[0]} />;
}
