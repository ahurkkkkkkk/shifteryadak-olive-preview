// Author: @mabae / ahura
import { NextResponse } from "next/server";
import type { DemoProduct } from "@shiftery/contracts";
import {
  canonicalProductUrl,
  cleanSeoBikeModel,
  cleanSeoSku,
  isTestCatalogProduct,
} from "@/lib/seo-helpers";

export async function GET() {
  const apiBase =
    process.env.SHIFTERY_API_BASE_URL ||
    process.env.NEXT_PUBLIC_RUST_API_URL ||
    "http://127.0.0.1:8787";

  let items: DemoProduct[] = [];
  try {
    const res = await fetch(`${apiBase}/api/v1/catalog/products?limit=500&page=1`, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const payload = (await res.json()) as { items?: DemoProduct[] };
      items = Array.isArray(payload.items) ? payload.items : [];
    }
  } catch {
    items = [];
  }

  const productLines = items
    .filter((p) => !isTestCatalogProduct(p) && Boolean(p.slug) && p.priceToman > 0)
    .slice(0, 300)
    .map((p) => {
      const seoSku = cleanSeoSku(p.sku, p.name, p.id);
      const seoModel = cleanSeoBikeModel(p.bikeModel, p.name) || "عمومی";
      const brand = (p.brand || "شیفتر یدک").trim();
      const url = canonicalProductUrl(p.slug);
      return `| ${p.name} | \`${seoSku}\` | ${brand} | ${seoModel} | ${p.category} | ${p.priceToman.toLocaleString("en-US")} Toman (${(p.priceToman * 10).toLocaleString("en-US")} IRR) | ${p.stockStatus === "in_stock" ? "موجود (In Stock)" : "ناموجود (Out of Stock)"} | ${url} |`;
    })
    .join("\n");

  const fullDoc = `# شیفتر یدک (Shifter Yadak) | پایگاه دانش کامل قطعات، تناسب فنی و قیمت موتورسیکلت ایران (Full RAG Context)

> این سند برای موتورهای جستجوی هوش مصنوعی (ChatGPT Search, Perplexity, Google Gemini, Claude) تولید شده است و شامل فهرست محصولات، کدهای فنی (OEM SKU)، جدول تناسب بین مدل‌ها (Interchange Graph) و راهنمای عیب‌یابی موتورسیکلت است.

## ۱. جدول تناسب و جایگزینی قطعات بین مدل‌ها (Verified Fitment & Interchange Matrix)
- **صفحه کلاچ ۵ عددی (OEM: 22201-KY0-830)**:
  - مدل اصلی: هوندا CG125
  - مدل‌های سازگار تاییدشده: کویر ۱۲۵، کویر ۱۵۰، نامی ۱۵۰، رهرو ۱۲۵، تکتاز ۱۲۵، پرواز ۱۲۵ (قطر بیرونی ۱۱۹ میلی‌متر، ۴۸ دندانه داخلی).
- **لنت ترمز جلو دیسکی سرامیکی (OEM: 06455-K59-A71)**:
  - مدل اصلی: هوندا کلیک ۱۵۰ (Honda Vario 150)
  - مدل‌های سازگار تاییدشده: هوندا کلیک 125i، کویر S2 150، گلکسی کلاب ۱۵۰، همتاز ۱۵۰.
- **شمع ایریدیوم پایه بلند (OEM: NGK-CPR8EAIX-9)**:
  - مدل اصلی: باجاج پالس NS200
  - مدل‌های سازگار تاییدشده: پالس RS200، بنلی TNT 250 تک‌سیلندر، تی‌وی‌اس آپاچی RTR 200، دامینار ۲۵۰ (رزوه ۱۰ میلی‌متر، پایه ۱۹ میلی‌متر).
- **ست زنجیر و خورشیدی ۴۲۸ اورینگ‌دار (OEM: TVS-N9322100)**:
  - مدل اصلی: تی‌وی‌اس آپاچی RTR 180
  - مدل‌های سازگار تاییدشده: آپاچی ۱۶۰ نسل اول، پالس ۱۸۰ UG4 (گام 428H، ۱۲۴ دانه، خورشیدی جلو ۱۴ و عقب ۴۶).
- **تسمه انتقال قدرت CVT دوطرف دنده (OEM: 23100-K36-J01)**:
  - مدل اصلی: هوندا کلیک ۱۵۰
  - مدل‌های سازگار تاییدشده: واریو ۱۵۰ تایلندی، کویر S2 150 موتور K36 (ابعاد ۸۱۵×۲۲ میلی‌متر، زاویه ۳۰ درجه).

## ۲. راهنمای عیب‌یابی سریع (Symptom → Faulty Part Diagnosis)
1. **صدای سوت یا جیغ هنگام ترمزگیری**: تمام شدن گوشت لنت ترمز یا شیشه‌ای شدن سطح لنت -> تعویض با لنت سرامیکی ضدسوت (\`/product-category/motorcycle-brake-safety\`).
2. **بد روشن شدن موتور در صبح و ریپ زدن**: فرسودگی الکترود شمع یا کیپ شدن فیلتر هوا -> بررسی شمع ایریدیوم و فیلتر هوا (\`/product-category/motorcycle-electrical-system\`).
3. **گاز هرز خوردن در سربالایی و افت شتاب**: تمام شدن صفحه کلاچ (در موتورهای دنده‌ای) یا ساییدگی تسمه و ساچمه CVT (در اسکوترهای کلیک و آیروکس) (\`/product-category/motorcycle-power-transmission\`).
4. **کوبش شدید کمک جلو و روغن‌ریزی**: پارگی کاسه‌نمد کمک جلو و تخلیه روغن کمک (\`/product-category/motorcycle-suspension\`).

## ۳. جدول نمونه موجودی و قیمت قطعات زنده (Live Catalog Inventory)

| نام قطعه | کد فنی (SKU) | برند | مدل موتور سازگار | دسته‌بندی | قیمت (تومان / ریال) | وضعیت موجودی | لینک مستقیم خرید |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${productLines}
`;

  return new NextResponse(fullDoc, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=900, stale-while-revalidate=86400",
    },
  });
}
