// Author: @mabae / ahura
import type { Metadata } from "next";
import "./globals.css";
import "./styles/olive-theme.css";
import "./styles/button-system.css";
import "./styles/olive-home.css";
import { StorefrontMotionProvider } from "@/components/motion-provider";
import VisualSearchModal from "@/components/search/visual-search-modal";
import { DemoCartProvider } from "./cart/cart-context";
import { DemoOrdersProvider } from "./orders/demo-orders-context";
import { ParskalaFooter } from "./shopping/parskala-footer";

export const metadata: Metadata = {
  metadataBase: new URL("https://shifteryadak.ir"),
  title: {
    default: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک",
    template: "%s | شیفتر یدک",
  },
  description:
    "فروشگاه تخصصی شیفتر یدک (موتور شما، تخصص ماست)؛ مرجع خرید قطعات یدکی اصلی، لوازم مصرفی، کلاه ایمنی و تجهیزات موتورسیکلت با تضمین اصالت.",
  keywords: [
    "خرید قطعات موتور",
    "لوازم یدکی موتورسیکلت",
    "خرید قطعات موتورسیکلت",
    "شیفتر یدک",
    "قطعات هوندا کلیک",
    "قطعات باجاج پالس",
    "قطعات بنلی",
    "لنت ترمز موتورسیکلت",
    "کلاه ایمنی موتورسیکلت",
    "جستجوی تصویری قطعات موتور",
  ],
  category: "ecommerce",
  icons: {
    icon: [
      { url: "/favicon.ico?v=20261118-1", sizes: "48x48" },
      { url: "/favicon-48x48.png?v=20261118-1", sizes: "48x48", type: "image/png" },
      { url: "/favicon-96x96.png?v=20261118-1", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png?v=20261118-1", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png?v=20261118-1", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico?v=20261118-1"],
    apple: [{ url: "/apple-touch-icon.png?v=20261118-1", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "https://shifteryadak.ir",
    siteName: "شیفتر یدک",
    title: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک",
    description:
      "فروشگاه تخصصی شیفتر یدک؛ مرجع خرید قطعات یدکی اصلی، لوازم مصرفی، کلاه ایمنی و تجهیزات موتورسیکلت با تضمین اصالت و ارسال سریع.",
  },
  twitter: {
    card: "summary_large_image",
    title: "خرید قطعات موتور و لوازم یدکی موتورسیکلت | شیفتر یدک",
    description:
      "خرید آنلاین قطعات اصلی هوندا کلیک، پالس، آپاچی، بنلی و یاماها با ضمانت اصالت، جدول تناسب فنی و ارسال سریع.",
  },
};

const globalEntityGraphJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["AutoPartsStore", "Organization"],
      "@id": "https://shifteryadak.ir/#organization",
      name: "شیفتر یدک",
      alternateName: [
        "Shifter Yadak",
        "شیفتریدک",
        "Shifteryadak",
        "شیفت یدک",
        "شفتر یدک",
      ],
      url: "https://shifteryadak.ir",
      foundingDate: "2011",
      telephone: "+989129240735",
      email: "info@shifteryadak.ir",
      logo: {
        "@type": "ImageObject",
        url: "https://shifteryadak.ir/icon-512.png?v=20261118-1",
        width: 512,
        height: 512,
      },
      image: "https://shifteryadak.ir/opengraph-image",
      description:
        "مرجع تخصصی تامین قطعات یدکی اصلی، لوازم مصرفی، کلاه ایمنی و پایگاه داده تناسب قطعات موتورسیکلت در ایران با بیش از ۱۵ سال سابقه.",
      priceRange: "IRR",
      address: {
        "@type": "PostalAddress",
        streetAddress:
          "میدان رازی (میدان گمرک سابق)، ایستگاه متروی مهدیه، پاساژ بهمن، طبقه منفی یک",
        addressLocality: "تهران",
        addressRegion: "تهران",
        addressCountry: "IR",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: 35.6670034,
        longitude: 51.3981217,
      },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Saturday",
            "Sunday",
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
          ],
          opens: "09:00",
          closes: "18:00",
        },
      ],
      areaServed: {
        "@type": "Country",
        name: "Iran",
      },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+989129240735",
        email: "info@shifteryadak.ir",
        contactType: "customer support",
        availableLanguage: ["Persian", "fa"],
        areaServed: "IR",
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IR",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 10,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
      sameAs: [
        "https://www.instagram.com/shifter_yadak/",
        "https://t.me/shifter_yadak",
        "https://wa.me/989129240735",
        "https://eitaa.com/shifter_yadak",
        "https://rubika.ir/shifter_yadak",
        "https://aparat.com/shifter_yadak",
        "https://trustseal.enamad.ir/?id=353203&Code=QMJYMjHtzmofichCQAdE",
        "https://logo.samandehi.ir/Verify.aspx?id=349031&p=xlaoaodspfvlobpdxlaorfth",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://shifteryadak.ir/#website",
      url: "https://shifteryadak.ir",
      name: "شیفتر یدک",
      inLanguage: "fa-IR",
      publisher: {
        "@id": "https://shifteryadak.ir/#organization",
      },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://shifteryadak.ir/search?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

const speculationRulesJson = JSON.stringify({
  prerender: [
    {
      where: {
        and: [
          { href_matches: "/*" },
          { not: { href_matches: "/cart*" } },
          { not: { href_matches: "/checkout*" } },
          { not: { href_matches: "/account*" } },
          { not: { href_matches: "/admin*" } },
        ],
      },
      eagerness: "moderate",
    },
  ],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa-IR" dir="rtl">
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title="فید محصولات شیفتر یدک"
          href="https://shifteryadak.ir/feed/google-merchant.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(globalEntityGraphJsonLd),
          }}
        />
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: speculationRulesJson,
          }}
        />
      </head>
      <body>
        <StorefrontMotionProvider>
          <DemoCartProvider>
            <DemoOrdersProvider>
              {children}
              <ParskalaFooter />
              <VisualSearchModal />
            </DemoOrdersProvider>
          </DemoCartProvider>
        </StorefrontMotionProvider>
      </body>
    </html>
  );
}
