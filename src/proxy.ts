// Author: @mabae / ahura
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { demoSeoRedirects } from "@shiftery/contracts";
import { checkUserSectionAccess, verifyAdminToken } from "@/lib/admin-auth";
import { encodeSlugPath } from "@/lib/seo-helpers";
import migratedWpPostSlugs from "@/lib/wp-post-slugs.json";

const CANONICAL_HOST = "shifteryadak.ir";
const MIGRATED_WP_POST_SLUGS = new Set(
  migratedWpPostSlugs.map((slug) => slug.toLowerCase()),
);

const CATEGORY_ROUTER_MAP: Record<string, string> = {
  "/accessories/": "/product-category/motorcycle-accessories-sport",
  "/helmets/": "/product-category/motorcycle-helmets",
  "/helmet/": "/product-category/motorcycle-helmets",
  "/gloves/": "/product-category/rider-gear",
  "/jacket/": "/product-category/rider-gear",
  "/boots/": "/product-category/rider-gear",
  "/glasses/": "/product-category/motorcycle-goggles",
  "/protectors/": "/product-category/rider-gear",
  "/riding-gear/": "/product-category/rider-gear",
  "/spare-parts/": "/product-category/motorcycle-spare-parts",
  "/body-parts/": "/product-category/motorcycle-body-parts",
  "/engine-parts/": "/product-category/motorcycle-engine-parts",
  "/electrical-parts/": "/product-category/motorcycle-electrical-system",
  "/suspension-parts/": "/product-category/motorcycle-suspension",
  "/brake-parts/": "/product-category/motorcycle-brake-safety",
  "/transmission-parts/": "/product-category/motorcycle-power-transmission",
  "/exhaust-parts/": "/product-category/motorcycle-engine-parts",
  "/cooling-parts/": "/product-category/motorcycle-engine-parts",
  "/fuel-parts/": "/product-category/motorcycle-fuel-air-system",
  "/wheels-and-tires/": "/product-category/motorcycle-wheels-tires",
  "/tires/": "/product-category/motorcycle-wheels-tires",
  "/oils-and-fluids/": "/product-category/engine-oil",
  "/consumables/": "/product-category/motorcycle-consumables-service",
  "/filters/": "/product-category/motorcycle-consumables-service",
  "/spark-plugs/": "/product-category/motorcycle-electrical-system",
  "/brake-pads/": "/product-category/brake-pads",
  "/chain-and-sprocket/": "/product-category/motorcycle-power-transmission",
  "/battery/": "/product-category/motorcycle-electrical-system",
  "/lights/": "/product-category/headlight",
  "/mirrors/": "/product-category/motorcycle-accessories-sport",
  "/locks/": "/product-category/motorcycle-accessories-sport",
  "/covers/": "/product-category/motorcycle-accessories-sport",
  "/bags-and-boxes/": "/product-category/motorcycle-accessories-sport",
  "/handlebar-accessories/": "/product-category/motorcycle-accessories-sport",
  "/phone-holder/": "/product-category/motorcycle-accessories-sport",
  "/stickers/": "/product-category/motorcycle-accessories-sport",
  "/tools/": "/product-category/motorcycle-accessories-sport",
  "/honda-parts/": "/product-category/honda-125-parts",
  "/benelli-parts/": "/product-category/motorcycle-model-spare-parts",
  "/apache-parts/": "/product-category/apache-parts",
};

const LEGACY_PRODUCT_CATEGORY_ALIASES: Record<string, string> = {
  "spare-parts": "/product-category/motorcycle-spare-parts",
  "spare-parts/body-and-frame": "/product-category/motorcycle-body-parts",
  "spare-parts/engine": "/product-category/motorcycle-engine-parts",
  "spare-parts/electrical": "/product-category/motorcycle-electrical-system",
  "spare-parts/electrical/battery": "/product-category/motorcycle-electrical-system",
  "spare-parts/suspension": "/product-category/motorcycle-suspension",
  "spare-parts/brakes": "/product-category/motorcycle-brake-safety",
  "spare-parts/transmission": "/product-category/motorcycle-power-transmission",
  "spare-parts/transmission/chain-and-sprocket": "/product-category/motorcycle-power-transmission",
  "spare-parts/exhaust": "/product-category/motorcycle-engine-parts",
  "spare-parts/cooling": "/product-category/motorcycle-engine-parts",
  "spare-parts/fuel-system": "/product-category/motorcycle-fuel-air-system",
  "spare-parts/wheels-and-tires": "/product-category/motorcycle-wheels-tires",
  "spare-parts/wheels-and-tires/tire": "/product-category/motorcycle-wheels-tires",
  "spare-parts/honda": "/product-category/honda-125-parts",
  "spare-parts/apache": "/product-category/apache-parts",
  "spare-parts/benelli": "/product-category/motorcycle-model-spare-parts",
  "engine-parts": "/product-category/motorcycle-engine-parts",
  "brake-system": "/product-category/motorcycle-brake-safety",
  "brakes": "/product-category/motorcycle-brake-safety",
  "electrical": "/product-category/motorcycle-electrical-system",
  "suspension": "/product-category/motorcycle-suspension",
  "transmission": "/product-category/motorcycle-power-transmission",
  "riding-gear": "/product-category/rider-gear",
  "riding-gear/helmet": "/product-category/motorcycle-helmets",
  "riding-gear/gloves": "/product-category/rider-gear",
  "riding-gear/jacket-and-pants": "/product-category/rider-gear",
  "riding-gear/boots": "/product-category/rider-gear",
  "riding-gear/goggles-and-visors": "/product-category/motorcycle-goggles",
  "riding-gear/protectors": "/product-category/rider-gear",
  "consumables": "/product-category/motorcycle-consumables-service",
  "consumables/oils-and-lubricants": "/product-category/engine-oil",
  "consumables/filters": "/product-category/motorcycle-consumables-service",
  "consumables/spark-plug": "/product-category/motorcycle-electrical-system",
  "consumables/brake-pads": "/product-category/brake-pads",
  "accessories": "/product-category/motorcycle-accessories-sport",
  "accessories/lighting": "/product-category/headlight",
  "accessories/mirrors": "/product-category/motorcycle-accessories-sport",
  "accessories/lock": "/product-category/motorcycle-accessories-sport",
  "accessories/cover": "/product-category/motorcycle-accessories-sport",
  "accessories/luggage-and-box": "/product-category/motorcycle-accessories-sport",
  "accessories/handlebar": "/product-category/motorcycle-accessories-sport",
  "accessories/phone-holder": "/product-category/motorcycle-accessories-sport",
  "accessories/stickers-and-pads": "/product-category/motorcycle-accessories-sport",
  "accessories/tools-and-maintenance": "/product-category/motorcycle-accessories-sport",
};

const LEGACY_WP_PAGE_AND_POST_MAP: Record<string, string> = {
  "my-account": "/account",
  "my-orders": "/account",
  "dashboard": "/account",
  "صفحه-اصلی": "/",
  "mainpage": "/",
  "test": "/",
  "صفحه-تستی": "/",
  "store-listing": "/shop",
  "فروش-ویژه": "/shop",
  "import": "/shop",
  "request-quote": "/shop",
  "فرصت‌های-شغلی": "/درباره-شیفتر-یدک",
  "فروش-در-پارس-کالا": "/تماس-با-شیفتر-یدک",
  "پنل-بازاریاب": "/",
  "ثبت-نام-بازاریاب": "/",
  "راهنمای-خرید-کلاچ-موتور-سیکلت": "/guide",
  "بهترین-برندهای-موتور-سیکلت-در-جهان": "/guide",
  "راهنمای-خرید-بهترین-روغن-موتور-سیکلت": "/guide",
  "کم-مصرف-ترین-موتور-سیکلت-ها-کدام-اند؟": "/guide",
  "راهنمای-خرید-موتور-سیکلت-برقی-و-لوازم-ی": "/guide",
  "راهنمای-خرید-کلاچ-موتور-سیکلت-2": "/guide",
  "بررسی-کامل-کلاه-کاسکت-موتور-سیکت": "/guide",
  "اقدامات-مؤثر-در-افزایش-طول-عمر-لنت-ترمز": "/guide",
  "عوامل-مؤثر-در-کاهش-مصرف-سوخت-موتورسیکل": "/guide",
  "بهترین-زمان-تعویض-لاستیک-موتور-سیکلت": "/guide",
  "موتور-هوندا125-را-بیشتر-بشناسید": "/guide",
  "نقش-کلاه-ایمنی-در-ایمنی-موتورسواران": "/guide",
  "ضعیف-شدن-باتری-موتورسیکلت": "/guide",
  "آموزش-کامل-زنجیر-چرخ-موتور-سیکلت": "/guide",
  "0-تا-100-لنت-ترمز-موتور-سیکلت": "/guide",
  "motorcycle-chain-failure-signs": "/guide",
  "motorcycle-gearbox-oil-location": "/guide",
  "motorcycle-oil-gauge-location": "/guide",
  "radiator-roghan-motor-siklet": "/guide",
  "motorcycle-oil-guide": "/guide",
  "oil-consumption-motorcycle": "/guide",
  "best-honda-motorcycle-oil-guide": "/guide",
  "motorcycle-oil-filter-location": "/guide",
  "motorcycle-oil-types": "/guide",
  "benelli-motorcycle-oil-capacity": "/guide",
  "best-motorcycle-oil-guide": "/guide",
  "motorcycle-oil-change-price": "/guide",
  "oil-change-new-motorcycle": "/guide",
  "motorcycle-transmission-oil-change-guide": "/guide",
  "motorcycle-oil-types-guide": "/guide",
  "motorcycle-oil-guide-2": "/guide",
  "rahnama-enteghab-roghan-motor-siklet": "/guide",
  "motorcycle-oil-leak-repair-cost": "/guide",
  "motorcycle-helmet-buying-guide": "/guide",
  "motorcycle-brake-pad-wear-signs": "/guide",
};

const FACET_QUERY_KEYS = [
  "filtering",
  "orderby",
  "min_price",
  "max_price",
  "rating_filter",
  "on_sale",
  "in_stock",
];

function rawHost(request: NextRequest): string {
  return (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    .trim();
}

function buildRedirectUrl(request: NextRequest, targetPath: string): URL {
  const host = rawHost(request);
  const hostLower = host.toLowerCase();
  const effectiveHost = hostLower === `www.${CANONICAL_HOST}` ? CANONICAL_HOST : host;
  const proto =
    request.headers.get("x-forwarded-proto") ??
    (effectiveHost && !effectiveHost.startsWith("127.0.0.1") && !effectiveHost.startsWith("localhost")
      ? "https"
      : "http");
  if (effectiveHost) {
    return new URL(targetPath, `${proto}://${effectiveHost}`);
  }
  return new URL(targetPath, request.url);
}

function applySecurityHeaders(response: NextResponse, pathname: string): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-DNS-Prefetch-Control", "on");

  if (
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/admin")
  ) {
    response.headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
  }
  return response;
}

function isSafeInternalRedirect(candidate: string | null): boolean {
  if (!candidate) return true;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("/http:") || lower.startsWith("/https:") || lower.includes("javascript:")) {
    return false;
  }
  return true;
}

function adminToken(request: NextRequest): string | null {
  return request.cookies.get("shifter_admin_session")?.value || null;
}

function sameOriginMutation(request: NextRequest): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return false;
  try {
    const origin = new URL(originHeader);
    const host = rawHost(request).toLowerCase();
    return Boolean(host) && origin.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function adminSectionForPath(pathname: string): string | null {
  const prefix = "/api/v1/admin/";
  if (!pathname.startsWith(prefix)) return null;
  const route = pathname.slice(prefix.length).split("/").filter(Boolean);
  const first = route[0] || "dashboard";
  const sectionByRoute: Record<string, string> = {
    analytics: "analytics",
    backups: "backups",
    cache: "performance",
    catalog: "products",
    "catalog-taxonomy": "catalog-taxonomy",
    customers: "customers",
    discounts: "promotions",
    emails: "settings",
    imports: "imports",
    media: "media",
    orders: "orders",
    payments: "payments",
    plugins: "plugins",
    pricing: "imports",
    products: "products",
    promotions: "promotions",
    records: route[1] || "",
    search: "search",
    seo: "seo",
    settings: "settings",
    shipping: "shipping",
    sms: "sms",
    "site-health": "site-health",
    system: "site-health",
    users: "users",
  };
  return sectionByRoute[first] || null;
}

function adminPageSection(pathname: string): string {
  const segment = pathname.replace(/^\/admin\/?/, "").split("/")[0] || "dashboard";
  if (segment === "access-denied") return "access-denied";
  if (segment === "catalog-taxonomy") return "catalog-taxonomy";
  if (segment === "content") return "content";
  if (segment === "site-health") return "site-health";
  return segment;
}

function isAdminApi(pathname: string): boolean {
  return (
    pathname === "/api/v1/admin" ||
    pathname.startsWith("/api/v1/admin/") ||
    pathname === "/api/admin/users" ||
    pathname.startsWith("/api/admin/users/") ||
    pathname === "/api/admin/auth/logout" ||
    ["/api/v1/ahura", "/api/v1/ahura-v16", "/api/v1/csv-compare"].some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  );
}

function requiresMainAdmin(pathname: string): boolean {
  return (
    pathname.startsWith("/api/v1/ahura") ||
    pathname.startsWith("/api/v1/csv-compare") ||
    pathname === "/api/v1/admin/users" ||
    pathname.startsWith("/api/v1/admin/users/") ||
    pathname === "/api/admin/users" ||
    pathname.startsWith("/api/admin/users/")
  );
}

function adminFailure(message: string, status: number): NextResponse {
  return NextResponse.json({ ok: false, message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const hostLower = rawHost(request).toLowerCase();
  const isWwwHost = hostLower === `www.${CANONICAL_HOST}`;
  const isSafeMethod = request.method === "GET" || request.method === "HEAD";

  // 0a. CVE-2025-29927 Mitigation
  if (request.headers.has("x-middleware-subrequest")) {
    return new NextResponse("Forbidden (Invalid subrequest header)", { status: 403 });
  }

  // Server-side admin page and API authorization uses only the HttpOnly session cookie.
  const isAdminLogin = pathname === "/admin/login";
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const protectsApi = isAdminApi(pathname);
  if ((isAdminPage && !isAdminLogin) || protectsApi) {
    const token = adminToken(request);
    const session = token ? verifyAdminToken(token) : null;
    if (!session) {
      if (protectsApi) return adminFailure("احراز هویت مدیر معتبر نیست یا منقضی شده است.", 401);
      const nextPath = `${pathname}${request.nextUrl.search}`;
      return NextResponse.redirect(buildRedirectUrl(request, `/admin/login?next=${encodeURIComponent(nextPath)}`));
    }

    if (requiresMainAdmin(pathname) && !session.isMainAdmin && session.role !== "super_admin") {
      return protectsApi
        ? adminFailure("این عملیات فقط برای مدیر کل مجاز است.", 403)
        : NextResponse.redirect(buildRedirectUrl(request, "/admin/access-denied"));
    }

    if (isAdminPage && !isAdminLogin && pathname !== "/admin/access-denied") {
      const section = adminPageSection(pathname);
      if (!checkUserSectionAccess(session, section)) {
        return NextResponse.redirect(buildRedirectUrl(request, "/admin/access-denied"));
      }
    }

    if (protectsApi) {
      const section = adminSectionForPath(pathname);
      if (section === null || (section !== "users" && !checkUserSectionAccess(session, section))) {
        if (!session.isMainAdmin && session.role !== "super_admin") {
          return adminFailure("برای این بخش دسترسی ندارید.", 403);
        }
      }
      const cookieToken = request.cookies.get("shifter_admin_session")?.value;
      if (cookieToken && !["GET", "HEAD", "OPTIONS"].includes(request.method) && !sameOriginMutation(request)) {
        return adminFailure("درخواست تغییریابنده باید از همان مبدأ پنل ارسال شود.", 403);
      }
    }
  }

  // 0b. Open Redirect Prevention on callbackUrl / redirect_to parameters
  const redirectCandidate = searchParams.get("redirect_to") ?? searchParams.get("callbackUrl");
  if (redirectCandidate && !isSafeInternalRedirect(redirectCandidate)) {
    return NextResponse.redirect(buildRedirectUrl(request, "/account"), 302);
  }

  // 0c. Legacy Yoast SEO Sitemap URLs -> New Sitemap Endpoints
  if (pathname === "/sitemap_index.xml") {
    return NextResponse.redirect(buildRedirectUrl(request, "/sitemap.xml"), 301);
  }
  if (/^\/product-sitemap\d*\.xml$/i.test(pathname)) {
    return NextResponse.redirect(buildRedirectUrl(request, "/sitemap-products.xml"), 301);
  }
  if (pathname === "/product_cat-sitemap.xml") {
    return NextResponse.redirect(buildRedirectUrl(request, "/sitemap-categories.xml"), 301);
  }
  if (
    /^\/(post|page|category|brand|author|product_shipping_class|pa_[^/]+)-sitemap\d*\.xml$/i.test(
      decodeURIComponent(pathname),
    )
  ) {
    return NextResponse.redirect(buildRedirectUrl(request, "/sitemap.xml"), 301);
  }

  // 0d. Normalize double URL-encoded (%25...) slugs & legacy synthetic `/product-category/...` slugs in a single 301 hop
  if (isSafeMethod && (pathname.startsWith("/product/") || pathname.startsWith("/product-category/"))) {
    const isCategory = pathname.startsWith("/product-category/");
    const prefix = isCategory ? "/product-category/" : "/product/";
    const restRaw = pathname.slice(prefix.length).replace(/^\/+|\/+$/g, "");
    if (isCategory) {
      const lowerRest = restRaw.toLowerCase();
      const aliasTarget = LEGACY_PRODUCT_CATEGORY_ALIASES[lowerRest];
      if (aliasTarget) {
        const qs = request.nextUrl.search;
        return NextResponse.redirect(buildRedirectUrl(request, `${aliasTarget}${qs}`), 301);
      }
    }
    if (/%25[0-9a-f]{2}/i.test(restRaw)) {
      const normalizedRest = encodeSlugPath(restRaw);
      if (normalizedRest) {
        const qs = request.nextUrl.search;
        return NextResponse.redirect(buildRedirectUrl(request, `${prefix}${normalizedRest}${qs}`), 301);
      }
    }
  }

  // 1. WooCommerce legacy BajetPay callback query parameter (`/?wc-api=WC_Gateway_Bajetpay`)
  if (searchParams.get("wc-api") === "WC_Gateway_Bajetpay") {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/wc-api/WC_Gateway_Bajetpay";
    return NextResponse.rewrite(rewriteUrl);
  }

  // 1b. WordPress legacy admin paths (`/wp-admin`, `/wp-login.php`) -> `/admin`
  if (pathname === "/wp-admin" || pathname.startsWith("/wp-admin/") || pathname === "/wp-login.php") {
    return NextResponse.redirect(buildRedirectUrl(request, "/admin"), 301);
  }

  // 1c. WordPress legacy search query (`/?s=...`) -> `/search?q=...`
  if (pathname === "/" && searchParams.has("s")) {
    const q = searchParams.get("s") ?? "";
    const target = q ? `/search?q=${encodeURIComponent(q)}` : "/search";
    return NextResponse.redirect(buildRedirectUrl(request, target), 301);
  }

  // 2. Yoast SEO Premium & WooCommerce taxonomy query redirects
  const tax = searchParams.get("taxonomy");
  if (tax === "pa_helmet-models" || tax === "pa_helmet-brand") {
    return NextResponse.redirect(buildRedirectUrl(request, "/"), 301);
  }
  if (tax === "product_shipping_class") {
    return NextResponse.redirect(buildRedirectUrl(request, "/shop"), 301);
  }

  // 3. WordPress legacy numeric shortlinks (`?p=`, `?page_id=`, `?product_id=`, `/p/:id`)
  const pathShortlinkMatch = pathname.match(/^\/p\/(\d+)\/?$/);
  if (
    pathShortlinkMatch ||
    (pathname === "/" &&
      (searchParams.has("p") || searchParams.has("page_id") || searchParams.has("product_id")))
  ) {
    const pageId = searchParams.get("page_id");
    if (pageId) {
      const pageMap: Record<string, string> = {
        "2": "/",
        "5": "/cart",
        "6": "/checkout",
        "7": "/shop",
        "8": "/account",
        "9": "/account",
        "14": "/cart",
        "15": "/checkout",
        "16": "/shop",
        "17": "/account",
      };
      if (pageMap[pageId]) {
        return NextResponse.redirect(buildRedirectUrl(request, pageMap[pageId]), 301);
      }
    }

    const postId = pathShortlinkMatch?.[1] ?? searchParams.get("p") ?? searchParams.get("product_id") ?? pageId;
    if (postId) {
      try {
        const res = await fetch(
          `https://shifteryadak.ir/api/v1/seo/resolve?p=${encodeURIComponent(postId)}`,
          { cache: "no-store", signal: AbortSignal.timeout(400) },
        );
        if (res.ok) {
          const data = (await res.json()) as { redirectTo?: string };
          if (data.redirectTo) {
            return NextResponse.redirect(
              buildRedirectUrl(request, data.redirectTo.replace(/\/+$/, "") || "/"),
              301,
            );
          }
        }
      } catch {
        // Fallback: /product/:id resolves numeric IDs directly via getProduct(slug)
      }
      if (/^\d+$/.test(postId)) {
        return NextResponse.redirect(buildRedirectUrl(request, `/product/${postId}`), 301);
      }
    }
    return NextResponse.redirect(buildRedirectUrl(request, "/shop"), 301);
  }

  // 4. `shifter-category-router.php`: 40 short-slug 301 redirects (single-hop, no redirect chain)
  const normalizedPath = pathname === "/" ? "/" : `/${pathname.replace(/^\/+|\/+$/g, "")}/`;
  const categoryRouterTarget = CATEGORY_ROUTER_MAP[normalizedPath.toLowerCase()];
  if (categoryRouterTarget) {
    const cleanTarget =
      categoryRouterTarget === "/" ? "/" : categoryRouterTarget.replace(/\/+$/, "");
    return NextResponse.redirect(buildRedirectUrl(request, cleanTarget), 301);
  }

  // 5. `wpseo-premium-redirects-base`: Yoast SEO Premium 301 redirects (single-hop)
  const decodedPath = (() => {
    try {
      return decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "");
    } catch {
      return pathname.replace(/^\/+|\/+$/g, "");
    }
  })();

  for (const rule of demoSeoRedirects.redirects) {
    const fromClean = (() => {
      try {
        return decodeURIComponent(rule.from).replace(/^\/+|\/+$/g, "");
      } catch {
        return rule.from.replace(/^\/+|\/+$/g, "");
      }
    })();
    if (
      !MIGRATED_WP_POST_SLUGS.has(decodedPath.toLowerCase()) &&
      fromClean &&
      (fromClean === decodedPath || rule.from === normalizedPath)
    ) {
      const cleanTarget = rule.to === "/" ? "/" : rule.to.replace(/\/+$/, "");
      return NextResponse.redirect(buildRedirectUrl(request, cleanTarget), rule.status || 301);
    }
  }

  // 5b. Legacy WordPress Pages, My-Account subroutes, Blog Posts, Brand Taxonomies & Attribute Archives
  const decodedLower = decodedPath.toLowerCase();
  if (decodedLower === "my-account" || decodedLower.startsWith("my-account/")) {
    return NextResponse.redirect(buildRedirectUrl(request, "/account"), 301);
  }
  if (
    !MIGRATED_WP_POST_SLUGS.has(decodedLower) &&
    (LEGACY_WP_PAGE_AND_POST_MAP[decodedPath] || LEGACY_WP_PAGE_AND_POST_MAP[decodedLower])
  ) {
    const target = LEGACY_WP_PAGE_AND_POST_MAP[decodedPath] ?? LEGACY_WP_PAGE_AND_POST_MAP[decodedLower];
    return NextResponse.redirect(buildRedirectUrl(request, target), 301);
  }
  if (decodedLower.startsWith("brand/")) {
    const brandSlug = decodedPath.slice("brand/".length).replace(/\/+$/g, "");
    const target = brandSlug ? `/shop?brand=${encodeURIComponent(brandSlug)}` : "/shop";
    return NextResponse.redirect(buildRedirectUrl(request, target), 301);
  }
  if (decodedLower.startsWith("category/")) {
    const catSlug = decodedPath.slice("category/".length).replace(/\/+$/g, "");
    if (catSlug === "motorcycle-accessories") {
      return NextResponse.redirect(buildRedirectUrl(request, "/product-category/motorcycle-accessories-sport"), 301);
    }
    if (catSlug === "motorcycle-spare-parts") {
      return NextResponse.redirect(buildRedirectUrl(request, "/product-category/motorcycle-spare-parts"), 301);
    }
    if (catSlug === "motorcycle") {
      return NextResponse.redirect(buildRedirectUrl(request, "/shop"), 301);
    }
    return NextResponse.redirect(buildRedirectUrl(request, "/guide"), 301);
  }
  if (decodedLower.startsWith("motor-brand/")) {
    const motorBrand = decodedPath.slice("motor-brand/".length).replace(/\/+$/g, "");
    const target = motorBrand ? `/find-parts?q=${encodeURIComponent(motorBrand)}` : "/find-parts";
    return NextResponse.redirect(buildRedirectUrl(request, target), 301);
  }
  if (decodedLower.startsWith("color-selector/")) {
    return NextResponse.redirect(buildRedirectUrl(request, "/shop"), 301);
  }
  if (decodedLower.startsWith("granti/") || decodedLower.startsWith("author/")) {
    return NextResponse.redirect(buildRedirectUrl(request, "/"), 301);
  }

  // 5c. Canonicalize `www.shifteryadak.ir` -> `shifteryadak.ir` in a single 301 hop (GET/HEAD only)
  if (isWwwHost && isSafeMethod) {
    const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    return NextResponse.redirect(
      new URL(`${cleanPath}${request.nextUrl.search}`, `https://${CANONICAL_HOST}`),
      301,
    );
  }

  // 6. `shifter-filter-cat-canonical-fix.php`: validate `?filter_cat=`
  const filterCat = searchParams.get("filter_cat");
  if (filterCat !== null) {
    const trimmed = filterCat.trim();
    const isSinglePositiveInt = /^[1-9]\d*$/.test(trimmed);
    if (!isSinglePositiveInt) {
      return new NextResponse("Not Found (Invalid filter_cat facet parameter)", {
        status: 404,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "X-Shifter-Rule": "shifter-filter-cat-canonical-fix.php",
        },
      });
    }
    const response = applySecurityHeaders(NextResponse.next(), pathname);
    response.headers.set("X-Robots-Tag", "noindex, follow");
    response.headers.set("X-Shifter-Rule", "shifter-filter-cat-canonical-fix.php");
    return response;
  }

  // 7. `shifter-robots-facets.php`: force `noindex, follow` on faceted query parameters
  const hasFacetParam =
    FACET_QUERY_KEYS.some((key) => searchParams.has(key)) ||
    Array.from(searchParams.keys()).some(
      (k) => k.startsWith("filter_") || k.startsWith("query_type_"),
    );

  if (hasFacetParam) {
    const response = applySecurityHeaders(NextResponse.next(), pathname);
    response.headers.set("X-Robots-Tag", "noindex, follow");
    response.headers.set("X-Shifter-Rule", "shifter-robots-facets.php");
    return response;
  }

  return applySecurityHeaders(NextResponse.next(), pathname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
