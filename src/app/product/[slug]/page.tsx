// Author: @mabae / ahura
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getProduct, listCatalog } from "@/lib/catalog";
import {
  INDEXABLE_ROBOTS,
  buildSeoProductDescription,
  canonicalCategoryUrl,
  canonicalProductUrl,
  cleanSeoBikeModel,
  cleanSeoCategory,
  cleanSeoSku,
  decodeMulti,
  encodeSlugPath,
  isCorruptedOrEmptySku,
  isTestCatalogProduct,
  resolveMerchantImageUrl,
  truncateMetaDescription,
} from "@/lib/seo-helpers";
import AddToCartButton from "../../cart/add-to-cart-button";
import VariationBuyBox from "./variation-buy-box";
import ShoppingFlowHeader from "../../shopping/flow-header";
import ProductArt from "../../shopping/product-art";
import ProductGallery from "../../shopping/product-gallery";
import ParskalaPdpPanels from "./parskala-pdp-panels";
import ProductReviews from "./product-reviews";
import { ProductVisitTracker } from "./visit-tracker";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
};

const formatMoney = (amount: number) => new Intl.NumberFormat("fa-IR").format(amount) + " تومان";
const toRial = (toman: number) => Math.max(0, toman) * 10;

function productDescriptionText(markup: string | null | undefined): string {
  if (!markup) return "";

  const namedEntities: Record<string, string> = {
    amp: "&",
    apos: "'",
    bull: "•",
    copy: "©",
    deg: "°",
    gt: ">",
    hellip: "…",
    laquo: "«",
    ldquo: "“",
    lsquo: "‘",
    lt: "<",
    mdash: " ",
    middot: "·",
    nbsp: " ",
    ndash: "–",
    quot: '"',
    raquo: "»",
    rdquo: "”",
    reg: "®",
    rsquo: "’",
    trade: "™",
    zwnj: "\u200c",
    zwj: "\u200d",
  };

  return markup
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|iframe|object|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<img\b[^>]*\balt\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi, (_tag, doubleQuoted, singleQuoted) => ` ${doubleQuoted || singleQuoted || ""} `)
    .replace(/<br\b[^>]*\/?>/gi, "\n")
    .replace(/<hr\b[^>]*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<\/(?:p|div|section|article|header|footer|h[1-6]|ul|ol|blockquote|pre|li|tr|table|figure|figcaption)\s*>/gi, "\n")
    .replace(/<\/(?:td|th)\s*>/gi, " | ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#(?:x[\da-f]+|\d+)|[a-z][\da-z]+);/gi, (entity, code) => {
      if (code[0] !== "#") return namedEntities[code.toLowerCase()] ?? entity;

      const isHex = code[1]?.toLowerCase() === "x";
      const point = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
      if (!Number.isFinite(point) || point <= 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) {
        return "";
      }
      return String.fromCodePoint(point);
    })
    .replace(/\u00a0/g, " ")
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function generateMetadata({
  params,
  searchParams,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const product = await getProduct(decodeMulti(slug), query.q);
  if (!product) {
    return {
      title: "محصول پیدا نشد",
    };
  }

  const isTestItem = isTestCatalogProduct(product);
  const isInStock = product.stockStatus === "in_stock" && product.quantity > 0 && product.priceToman > 0;
  const canonicalUrl = canonicalProductUrl(product.slug);
  const seoSku = cleanSeoSku(product.sku, product.name, product.id);
  const seoModel = cleanSeoBikeModel(product.bikeModel, product.name);
  const seoDesc = buildSeoProductDescription(product);
  const metaDesc = truncateMetaDescription(seoDesc);
  const nameAlreadyHasSku = product.name.toLowerCase().includes(seoSku.toLowerCase());
  const modelSuffix =
    seoModel && !product.name.toLowerCase().includes(seoModel.toLowerCase())
      ? ` | مناسب ${seoModel}`
      : "";
  const skuSuffix = !nameAlreadyHasSku && !isCorruptedOrEmptySku(product.sku) ? ` (${seoSku})` : "";
  const pageTitle = `خرید ${product.name}${modelSuffix}${skuSuffix}`;

  return {
    title: pageTitle,
    description: metaDesc,
    alternates: isTestItem
      ? undefined
      : {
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
      title: `${pageTitle} | شیفتر یدک`,
      description: metaDesc,
      images: [
        {
          url: resolveMerchantImageUrl(product.imageUrl),
          alt: seoModel ? `${product.name} مناسب ${seoModel}` : product.name,
        },
      ],
    },
    other: isTestItem
      ? undefined
      : {
          product_id: product.id,
          product_name: product.name,
          product_price: String(isInStock ? product.priceToman : 0),
          product_old_price: String(product.priceToman),
          availability: isInStock ? "instock" : "outofstock",
          guarantee: "ضمانت اصالت و سلامت فیزیکی شیفتر یدک",
        },
    robots: isTestItem ? { index: false, follow: false } : INDEXABLE_ROBOTS,
  };
}

export default async function CanonicalProductPage({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const queryParams = await searchParams;
  const decodedSlug = decodeMulti(slug);
  const product = await getProduct(decodedSlug, queryParams.q);
  if (!product) notFound();

  const isInStock =
    product.stockStatus === "in_stock" && product.quantity > 0 && product.priceToman > 0;
  const displayPriceToman = isInStock ? product.priceToman : 0;
  // Variable products render a variation picker instead of the simple buy box.
  // Author: @mabae / ahura
  const productVariations = ((product as unknown as {
    variations?: Array<{ id: string; options: Record<string, string>; priceToman: number; regularPriceToman?: number; stockStatus: string; quantity: number; sku?: string; imageUrl?: string }>;
  }).variations ?? []);
  const hasVariations = productVariations.length > 0;
  const onSale =
    isInStock &&
    typeof product.salePriceToman === "number" &&
    typeof product.regularPriceToman === "number" &&
    product.salePriceToman > 0 &&
    product.salePriceToman < product.regularPriceToman;
  const salePercent = onSale
    ? Math.round(
        product.discountPercent && product.discountPercent > 0
          ? product.discountPercent
          : (((product.regularPriceToman ?? 0) - (product.salePriceToman ?? 0)) /
              (product.regularPriceToman ?? 1)) *
              100,
      )
    : 0;
  const priceIrr = toRial(displayPriceToman);
  const canonicalUrl = canonicalProductUrl(product.slug);
  const categorySlug = product.categorySlug || "motorcycle-spare-parts";
  const seoSku = cleanSeoSku(product.sku, product.name, product.id);
  const seoModel = cleanSeoBikeModel(product.bikeModel, product.name);
  const seoDesc = buildSeoProductDescription(product);
  const seoBrand = (product.brand || "شیفتر یدک").trim();
  const visibleDescription = productDescriptionText(product.description);

  const related = (await listCatalog({ category: categorySlug || product.category, limit: 10 }))
    .filter(
      (item) =>
        item.id !== product.id &&
        !isTestCatalogProduct(item) &&
        item.stockStatus === "in_stock" &&
        item.quantity > 0 &&
        item.priceToman > 0,
    )
    .slice(0, 4);

  const additionalProperty: Array<{ "@type": string; name: string; value: string }> = [
    {
      "@type": "PropertyValue",
      name: "کد فنی (OEM SKU)",
      value: seoSku,
    },
    {
      "@type": "PropertyValue",
      name: "برند سازنده",
      value: seoBrand,
    },
    {
      "@type": "PropertyValue",
      name: "ضمانت اصالت",
      value: "تضمین اصالت کالا و ۱۰ روز ضمانت بازگشت شیفتر یدک",
    },
  ];
  if (seoModel) {
    additionalProperty.splice(1, 0, {
      "@type": "PropertyValue",
      name: "مدل موتورسیکلت سازگار",
      value: seoModel,
    });
  }

  const seoCat = cleanSeoCategory(product.category);
  const shippingIrr = displayPriceToman >= 2_500_000 ? 0 : 650_000;

  const productSchemaNode: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: product.name,
    sku: seoSku,
    mpn: seoSku,
    description: seoDesc,
    image: [resolveMerchantImageUrl(product.imageUrl)],
    brand: {
      "@type": "Brand",
      name: seoBrand,
    },
    category: seoCat,
    additionalProperty,
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "IRR",
      price: priceIrr,
      validFrom: "2026-01-01T00:00:00Z",
      priceValidUntil: "2027-12-31",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: priceIrr,
        priceCurrency: "IRR",
        validFrom: "2026-01-01T00:00:00Z",
        validThrough: "2027-12-31T23:59:59Z",
      },
      itemCondition: "https://schema.org/NewCondition",
      availability: isInStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: {
        "@id": "https://shifteryadak.ir/#organization",
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IR",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 10,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: shippingIrr,
          currency: "IRR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "IR",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 1,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
        },
      },
    },
  };

  if (seoModel) {
    productSchemaNode.isAccessoryOrSparePartFor = {
      "@type": "Motorcycle",
      name: seoModel,
      model: seoModel,
      vehicleConfiguration: "Motorcycle",
    };
  }

  const productGraphJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      productSchemaNode,
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "خانه",
            item: "https://shifteryadak.ir",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "فروشگاه",
            item: "https://shifteryadak.ir/shop",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.category,
            item: canonicalCategoryUrl(categorySlug),
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.name,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="shopping-page" dir="rtl">
      {!isTestCatalogProduct(product) ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productGraphJsonLd) }}
        />
      ) : null}
      <ShoppingFlowHeader />
      <ProductVisitTracker
        product={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          sku: product.sku,
          priceToman: product.priceToman,
          imageUrl: product.imageUrl,
          category: product.category,
        }}
      />

      <nav className="shifter-breadcrumb" aria-label="مسیر راهنمای صفحه">
        <Link href="/">خانه</Link>
        <span>/</span>
        <Link href="/search">فروشگاه و سرچ پیشرفته</Link>
        <span>/</span>
        <Link href={`/product-category/${encodeSlugPath(categorySlug)}`}>
          {product.category}
        </Link>
        <span>/</span>
        <strong>{product.name}</strong>
      </nav>

      <article className="shifter-pdp-card shifter-animated-card">
        <div className="shifter-pdp-media">
          <ProductGallery
            images={product.galleryUrls ?? []}
            sku={product.sku}
            category={product.category}
            imageUrl={product.imageUrl}
            alt={product.name}
          />
        </div>

        <div className="shifter-pdp-info">
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <span className={isInStock ? "stock-pill" : "stock-pill out"}>
              {isInStock ? "موجود در انبار و آماده ارسال" : "ناموجود در انبار"}
            </span>
            <span className="sku-pill" dir="ltr">
              SKU: {product.sku}
            </span>
          </div>

          <h1 style={{ fontSize: "1.6rem", fontWeight: 900, color: "#1d2518", margin: "0.65rem 0 1.25rem" }}>
            {product.name}
          </h1>

          <div
            className="shifter-pdp-sales-count shifter-pdp-purchase-badge"
            aria-label={`تعداد فروش ثبت شده ${new Intl.NumberFormat("fa-IR").format(Math.max(0, product.purchaseCount ?? 0))} عدد`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              width: "fit-content",
              gap: "0.35rem",
              marginBottom: "1rem",
              padding: "0.4rem 0.75rem",
              border: "1px solid var(--border)",
              borderRadius: "999px",
              background: "var(--olive-lime-soft)",
              color: "var(--olive-800)",
              fontSize: "0.82rem",
              fontWeight: 700,
            }}
          >
            <span>فروش ثبت‌شده</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(Math.max(0, product.purchaseCount ?? 0))}</strong>
            <span>عدد</span>
          </div>

          <div className="shifter-pdp-buy-box">
            {hasVariations ? (
              <VariationBuyBox
                productId={product.id}
                basePriceToman={product.priceToman}
                variations={productVariations}
              />
            ) : (
            <>
            <div>
              <span style={{ display: "block", fontSize: "0.82rem", color: "#5b6554" }}>
                قیمت مصرف‌کننده
              </span>
              {onSale ? (
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "1.55rem", fontWeight: 900, color: "#dc2626" }}>
                    {formatMoney(product.priceToman)}
                  </strong>
                  <span style={{ fontSize: "0.95rem", color: "#94a3b8", textDecoration: "line-through" }}>
                    {formatMoney(product.regularPriceToman ?? 0)}
                  </span>
                  <span
                    style={{
                      background: "#dc2626",
                      color: "#fff",
                      borderRadius: "999px",
                      padding: "0.15rem 0.55rem",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                    }}
                  >
                    ٪{new Intl.NumberFormat("fa-IR").format(salePercent)} تخفیف
                  </span>
                </div>
              ) : (
                <strong style={{ fontSize: "1.55rem", fontWeight: 900, color: "#334420" }}>
                  {isInStock ? formatMoney(product.priceToman) : "ناموجود"}
                </strong>
              )}
            </div>

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
              <AddToCartButton
                productId={product.id}
                maxQuantity={product.quantity}
                disabled={!isInStock}
                showStepper
              />
              <Link className="shopping-secondary-button shifter-cool-btn-outline" href="/cart">
                <CheckCircle2 size={16} /> مشاهده سبد خرید
              </Link>
            </div>
            </>
            )}
          </div>
        </div>
      </article>

      {visibleDescription ? (
        <section className="shifter-pdp-description" aria-labelledby="shifter-pdp-description-title">
          <h2 id="shifter-pdp-description-title">توضیحات محصول</h2>
          <div className="shifter-pdp-description-content">{visibleDescription}</div>
        </section>
      ) : null}

      {!isTestCatalogProduct(product) ? <ProductReviews productSlug={product.slug} /> : null}

      <div className="shifter-seo-hidden" aria-hidden="true" style={{ display: "none" }}>
        <ParskalaPdpPanels productId={product.id} productName={product.name} />
      </div>

      {related.length > 0 ? (
        <section style={{ marginTop: "2.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#1d2518" }}>
              {isInStock ? `قطعات مکمل و مشابه در دسته ${product.category}` : `قطعات جایگزین موجود در دسته ${product.category}`}
            </h2>
            <Link className="shopping-secondary-button" href={`/product-category/${encodeSlugPath(categorySlug)}`}>
              مشاهده همه <ArrowLeft size={15} />
            </Link>
          </div>
          <div className="shopping-product-grid" role="list">
            {related.map((item) => (
              <article key={item.id} className="shopping-product-card shifter-animated-card" role="listitem">
                <Link href={`/product/${encodeSlugPath(item.slug)}`} style={{ textDecoration: "none" }}>
                  <ProductArt
                    sku={item.sku}
                    category={item.category}
                    imageUrl={item.imageUrl}
                    alt={item.name}
                  />
                </Link>
                <h3>
                  <Link href={`/product/${encodeSlugPath(item.slug)}`} style={{ color: "inherit", textDecoration: "none" }}>
                    {item.name}
                  </Link>
                </h3>
                <div className="shopping-product-footer">
                  <div>
                    <span>قیمت</span>
                    <strong>{formatMoney(item.priceToman)}</strong>
                  </div>
                  <div className="shopping-product-actions">
                    <AddToCartButton
                      productId={item.id}
                      maxQuantity={item.quantity}
                      disabled={
                        item.stockStatus !== "in_stock" ||
                        item.quantity <= 0 ||
                        item.priceToman <= 0
                      }
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
