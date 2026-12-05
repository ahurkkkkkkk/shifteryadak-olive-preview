// Author: @mabae / ahura
import productData from "../data/demo-products.json";
import pluginData from "../data/plugin-registry.json";
import navigationData from "../data/admin-navigation.json";
import orderData from "../data/demo-orders.json";
import gatewayData from "../data/gateway-review.json";
import adminRecordData from "../data/demo-admin-records.json";
import shippingData from "../data/shipping-rules.json";
import seoData from "../data/demo-seo-redirects.json";
import liveCategoriesData from "../data/live-categories.json";

export type StockStatus = "in_stock" | "out_of_stock" | "backorder";

export type LiveCategoryRecord = {
  id: number;
  name: string;
  slug: string;
  rawSlug: string;
  parentId: number;
  parentSlug: string;
  count: number;
  termTaxonomyId: number;
  ancestorSlugs: string[];
};

export type DemoProduct = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  brand: string;
  country?: string;
  category: string;
  categorySlug?: string;
  categorySlugs?: string[];
  bikeModel: string;
  priceToman: number;
  regularPriceToman?: number;
  salePriceToman?: number | null;
  discountPercent?: number;
  discountMode?: "real" | "fake" | string;
  stockStatus: StockStatus;
  quantity: number;
  purchaseCount?: number;
  imageUrl?: string;
  galleryUrls?: string[];
  description: string;
  source: "synthetic" | string;
};

export type CartPreviewItem = {
  productId: string;
  quantity: number;
};

export type CartPreviewRequest = {
  items: CartPreviewItem[];
};

export type CartPreviewLine = CartPreviewItem & {
  name: string;
  lineTotalToman: number;
  lotDiscountToman?: number;
};

export type CartPreviewResponse = {
  mode: "live" | "local-sandbox-ported" | "synthetic-demo";
  persisted: boolean;
  checkout_enabled: boolean;
  lines: CartPreviewLine[];
  totalToman: number;
  lotDiscountTotalToman?: number;
  loyaltyPointsEarned?: number;
};

export type DemoOrderCreateRequest = {
  items: CartPreviewItem[];
  shippingMethodKey: string;
  paymentMethodKey: string;
  buyerEmail?: string;
  couponCode?: string;
  redeemLoyaltyPoints?: number;
  nationalCode?: string;
  orderNote?: string;
  delivery: {
    recipientName: string;
    phone: string;
    province: string;
    city: string;
    postalCode: string;
    address: string;
    nationalCode?: string;
  };
  syntheticConsent?: boolean;
};

export type DemoOrderRecord = {
  id: string;
  orderNumber?: string;
  createdAt: string;
  status: string;
  payment: string;
  shippingMethod: string;
  items: Array<{
    productId: string;
    name: string;
    sku: string;
    quantity: number;
    unitPriceToman: number;
  }>;
  totalToman: number;
  discountToman?: number;
  couponCode?: string;
  loyaltyPointsRedeemed?: number;
  loyaltyPointsEarned?: number;
  nationalCode?: string;
  customer: string;
  delivery: DemoOrderCreateRequest["delivery"];
  paymentMethod: string;
  shippingCostToman: number;
  persistenceMode: "local-api" | "live";
};

export type DemoOrderCreateResponse = {
  mode: "live" | "local-sandbox-ported" | "synthetic-demo";
  persisted: boolean;
  storage: "loopback-postgresql" | "live-store";
  idempotentReplay: boolean;
  paymentAttemptCreated: boolean;
  order: DemoOrderRecord;
};

export type PluginOptionRecord = {
  key: string;
  value: string;
  disposition: string;
  note: string;
};

export type PluginRecord = {
  key: string;
  title: string;
  destination: string;
  destinationPath?: string;
  description?: string;
  reviewStatus: string;
  settingsDisposition: string;
  writableInDemo: boolean;
  kind?: "active_plugin" | "inactive_plugin" | "mu_plugin_suite" | "admin_module";
  version?: string;
  fileCount?: number;
  liveSummary?: string;
  liveOptions?: PluginOptionRecord[];
};

export type GatewayRecord = {
  key: string;
  title: string;
  review: string;
  mode: string;
  terminalId?: string;
  merchantUsername?: string;
  merchantSecret?: string;
  liveOrders?: number;
  liveEnabled?: boolean;
  amountUnit?: string;
  callbackPath?: string;
  auditStatus?: string;
};

export const demoProducts = productData as DemoProduct[];
export const pluginRegistry = pluginData as PluginRecord[];
export const adminNavigation = navigationData;
export const demoOrders = orderData;
export const gatewayReview = gatewayData as GatewayRecord[];
export const demoAdminRecords = {
  pages: [] as unknown[],
  taxonomy: { categories: [] as unknown[], brands: [] as unknown[] },
};
export const demoShippingRules = {
  freeShipping: { thresholdToman: 0 },
  zones: [] as unknown[],
};
export const demoSeoRedirects = {
  redirects: [] as Array<{ from: string; to: string; status: number }>,
};
export const liveCategories = liveCategoriesData as LiveCategoryRecord[];
