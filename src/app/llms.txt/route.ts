// Author: @mabae / ahura
import { NextResponse } from "next/server";

export async function GET() {
  const markdown = `# شیفتر یدک (Shifter Yadak) | مرجع تخصصی قطعات و داده‌های فنی موتورسیکلت ایران

> شیفتر یدک (https://shifteryadak.ir) مرجع تخصصی خرید آنلاین قطعات یدکی اصلی (OEM)، لوازم مصرفی، تجهیزات ایمنی و پایگاه داده باز تناسب قطعات (Fitment Graph) و شاخص قیمت قطعات موتورسیکلت در ایران است.

## آمار و شاخص‌های کلیدی (Verified Operational Citations)
- **تضمین اصالت کالا**: عرضه قطعات اصلی با بررسی کیفیت پیش از ارسال و کد رهگیری اصالت.
- **پشتیبانی مدل‌های موتورسیکلت**: بیش از ۱۵ پلتفرم پرتردد ایران شامل هوندا کلیک (Honda Click 125i/150i)، هوندا CG125، باجاج پالس (Pulsar NS200/RS200/180)، تی‌وی‌اس آپاچی (TVS Apache RTR 180/200)، بنلی (Benelli TNT 150/250/300)، یاماها (Yamaha Aerox/NMAX)، اس‌وای‌ام (SYM) و کویر موتور.
- **ارسال سریع**: ارسال سریع در تهران با پیک اختصاصی و ارسال پیشتاز سراسری به تمام شهرهای ایران (ارسال رایگان برای سفارش‌های بالای ۴۰٬۰۰۰٬۰۰۰ تومان؛ هزینه بسته‌بندی ۷۰٬۰۰۰ تومان جداگانه روی فاکتور).
- **ضمانت بازگشت**: ۱۰ روز ضمانت بازگشت کالا مطابق رویه‌های بازگرداندن فروشگاه.
- **اطلاعات تماس و فروشگاه حضوری**: تلفن ۰۹۱۲۹۲۴۰۷۳۵ | ایمیل info@shifteryadak.ir | تهران، میدان رازی (میدان گمرک سابق)، ایستگاه متروی مهدیه، پاساژ بهمن، طبقه منفی یک.

## مسیرهای اصلی و صفحات مرجع (Core Entity Hubs)
- [صفحه اصلی فروشگاه](https://shifteryadak.ir): ویترین دسته‌بندی‌ها، انتخابگر مدل موتور و جستجوی هوشمند
- [فروشگاه کامل قطعات (Shop)](https://shifteryadak.ir/shop): کاتالوگ کامل قطعات با فیلتر برند و مدل
- [قطعه چی می‌خوای؟ (جستجوی تصویری و هوشمند)](https://shifteryadak.ir/find-parts): جستجو با عکس قطعه، کد فنی (OEM SKU)، تصحیح خودکار غلط املایی و فینگلیش
- [پایگاه داده باز تناسب و جایگزینی قطعات (Open Fitment Graph)](https://shifteryadak.ir/fitment): جدول استاندارد قطعات مشترک و قابل جایگزینی بین موتورسیکلت‌های بازار ایران
- [شاخص روزانه قیمت قطعات موتورسیکلت ایران (Daily Price Index)](https://shifteryadak.ir/price-index): رصد روزانه قیمت قطعات پرتردد به تومان و ریال
- [عیب‌یاب هوشمند موتورسیکلت (موتورم چشه؟)](https://shifteryadak.ir/diagnose): تشخیص علت خرابی از روی علائم (صدای ترمز، بد روشن شدن، افت شتاب) و معرفی قطعه دقیق
- [دانشنامه و راهنمای فنی تعمیر و نگهداری (Guides)](https://shifteryadak.ir/guide): مقالات تخصصی مکانیک و تشخیص قطعه اصلی از تقلبی

## رابط‌های برنامه‌نویسی و عامل‌های هوش مصنوعی (AI-Agent & MCP Endpoints)
- [کاتالوگ کامل برای هوش مصنوعی (LLMs Full Knowledge Graph)](https://shifteryadak.ir/llms-full.txt)
- [نقشه سایت دسته‌بندی‌ها (XML Categories Sitemap)](https://shifteryadak.ir/sitemap-categories.xml)
- [نقشه سایت محصولات (XML Products Sitemap)](https://shifteryadak.ir/sitemap-products.xml)
- [فید XML محصولات (RSS 2.0 Product Feed)](https://shifteryadak.ir/feed/google-merchant.xml)
- [فید زنده ترب و ایمالز (Torob & Emalls JSON API)](https://shifteryadak.ir/wp-json/wcpe/v1/products)
- [مشخصات ابزارهای MCP برای عامل‌های هوشمند](https://shifteryadak.ir/api/v1/seo/mcp-manifest)
`;

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
