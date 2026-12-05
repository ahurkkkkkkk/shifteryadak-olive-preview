// Author: @mabae / ahura
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export type VisitedProductRecord = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  priceToman: number;
  imageUrl?: string;
  category?: string;
  visitedAt: string;
  visitedAtFa: string;
};

export type CustomerActivityProfile = {
  phone: string;
  customerName: string;
  lastActiveAt: string;
  lastActiveAtFa: string;
  visitedProducts: VisitedProductRecord[];
  purchasedItems: Array<{
    orderId: string;
    orderDateFa: string;
    totalToman: number;
    items: Array<{
      id: string;
      name: string;
      sku: string;
      quantity: number;
      priceToman: number;
    }>;
  }>;
};

const DATA_DIR = path.resolve(process.cwd(), ".data");
// Keep the legacy file path so existing customer activity remains intact.
const ACTIVITY_FILE = path.join(DATA_DIR, "customer-activity-1yr.json");
const RECENT_VISIT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

const SEED_CUSTOMERS: CustomerActivityProfile[] = [
  {
    phone: "09123456789",
    customerName: "محمدرضا کریمی",
    lastActiveAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    lastActiveAtFa: "امروز",
    visitedProducts: [
      {
        id: "53092",
        slug: "53092",
        name: "لنت ترمز جلو هوندا کلیک ۱۵۰ اصلی تایلند",
        sku: "06455-K59-A71",
        priceToman: 685000,
        imageUrl: "/products/53092.png",
        category: "ترمز و لنت",
        visitedAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
        visitedAtFa: "امروز",
      },
      {
        id: "53513",
        slug: "53513",
        name: "تسمه تایم و انتقال قدرت هوندا کلیک ۱۵۰ Bando",
        sku: "23100-K36-J01",
        priceToman: 1420000,
        imageUrl: "/products/53513.png",
        category: "انتقال قدرت",
        visitedAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
        visitedAtFa: "دیروز",
      },
    ],
    purchasedItems: [
      {
        orderId: "SHF-98412",
        orderDateFa: "۱۴۰۵/۰۸/۱۸",
        totalToman: 2185000,
        items: [
          {
            id: "53092",
            name: "لنت ترمز جلو هوندا کلیک ۱۵۰ اصلی تایلند",
            sku: "06455-K59-A71",
            quantity: 1,
            priceToman: 685000,
          },
          {
            id: "53513",
            name: "تسمه تایم و انتقال قدرت هوندا کلیک ۱۵۰ Bando",
            sku: "23100-K36-J01",
            quantity: 1,
            priceToman: 1420000,
          },
        ],
      },
    ],
  },
  {
    phone: "09351122334",
    customerName: "حسین رضایی (تعمیرگاه مرکزی)",
    lastActiveAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
    lastActiveAtFa: "امروز",
    visitedProducts: [
      {
        id: "55933",
        slug: "55933",
        name: "کلاه ایمنی فک‌ثابت حرفه‌ای راپیدو",
        sku: "RPD-HLM-09",
        priceToman: 3450000,
        imageUrl: "/products/55933.png",
        category: "تجهیزات موتورسوار",
        visitedAt: new Date(Date.now() - 5 * 3600_000).toISOString(),
        visitedAtFa: "امروز",
      },
    ],
    purchasedItems: [
      {
        orderId: "SHF-98390",
        orderDateFa: "۱۴۰۵/۰۸/۱۵",
        totalToman: 3450000,
        items: [
          {
            id: "55933",
            name: "کلاه ایمنی فک‌ثابت حرفه‌ای راپیدو",
            sku: "RPD-HLM-09",
            quantity: 1,
            priceToman: 3450000,
          },
        ],
      },
    ],
  },
];

async function loadProfiles(): Promise<CustomerActivityProfile[]> {
  try {
    const raw = await readFile(ACTIVITY_FILE, "utf8");
    const parsed = JSON.parse(raw) as CustomerActivityProfile[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to seed
  }
  return SEED_CUSTOMERS;
}

function profileWithRecentVisits(profile: CustomerActivityProfile): CustomerActivityProfile {
  const cutoff = Date.now() - RECENT_VISIT_WINDOW_MS;
  return {
    ...profile,
    visitedProducts: (profile.visitedProducts || []).filter((visit) => {
      const visitedAt = Date.parse(visit.visitedAt || "");
      return Number.isFinite(visitedAt) && visitedAt >= cutoff;
    }),
  };
}

async function saveProfiles(profiles: CustomerActivityProfile[]): Promise<void> {
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(ACTIVITY_FILE, JSON.stringify(profiles, null, 2), "utf8");
  } catch {
    // Ignore read-only fs errors
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const phone = (searchParams.get("phone") || "").trim();
  const profiles = await loadProfiles();

  if (phone) {
    const found = profiles.find((p) => p.phone === phone);
    return NextResponse.json({
      profile: found ? profileWithRecentVisits(found) : {
        phone,
        customerName: "کاربر شیفتر یدک",
        lastActiveAt: new Date().toISOString(),
        lastActiveAtFa: "امروز",
        visitedProducts: [],
        purchasedItems: [],
      },
    });
  }

  return NextResponse.json({
    customers: profiles.map(profileWithRecentVisits),
    retentionDays: 30,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      type?: "visit" | "purchase";
      phone?: string;
      customerName?: string;
      product?: {
        id: string;
        slug: string;
        name: string;
        sku: string;
        priceToman: number;
        imageUrl?: string;
        category?: string;
      };
      purchase?: {
        orderId: string;
        totalToman: number;
        items: Array<{
          id: string;
          name: string;
          sku: string;
          quantity: number;
          priceToman: number;
        }>;
      };
    };

    const phone = (body.phone || "مهمان-مرورگر").trim();
    const customerName = (body.customerName || (phone.startsWith("09") ? `مشتری (${phone})` : "بازدیدکننده آنلاین")).trim();
    const nowIso = new Date().toISOString();
    let nowFa = "امروز";
    try {
      nowFa = new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date());
    } catch {}

    const profiles = await loadProfiles();
    let profile = profiles.find((p) => p.phone === phone);
    if (!profile) {
      profile = {
        phone,
        customerName,
        lastActiveAt: nowIso,
        lastActiveAtFa: nowFa,
        visitedProducts: [],
        purchasedItems: [],
      };
      profiles.unshift(profile);
    } else {
      profile.lastActiveAt = nowIso;
      profile.lastActiveAtFa = nowFa;
      if (body.customerName && body.customerName !== "کاربر شیفتر یدک") {
        profile.customerName = body.customerName;
      }
    }

    if (body.product && body.product.id) {
      const visit: VisitedProductRecord = {
        id: String(body.product.id),
        slug: String(body.product.slug || body.product.id),
        name: String(body.product.name || "قطعه موتورسیکلت"),
        sku: String(body.product.sku || ""),
        priceToman: Number(body.product.priceToman || 0),
        imageUrl: body.product.imageUrl,
        category: body.product.category,
        visitedAt: nowIso,
        visitedAtFa: nowFa,
      };
      profile.visitedProducts = [
        visit,
        ...profile.visitedProducts.filter((v) => v.id !== visit.id && v.slug !== visit.slug),
      ].slice(0, 200);
    }

    if (body.purchase && body.purchase.orderId) {
      profile.purchasedItems = [
        {
          orderId: body.purchase.orderId,
          orderDateFa: nowFa,
          totalToman: Number(body.purchase.totalToman || 0),
          items: Array.isArray(body.purchase.items) ? body.purchase.items : [],
        },
        ...profile.purchasedItems.filter((o) => o.orderId !== body.purchase!.orderId),
      ].slice(0, 100);
    }

    await saveProfiles(profiles);
    return NextResponse.json({ ok: true, profile: profileWithRecentVisits(profile) });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "خطا در ثبت فعالیت" },
      { status: 500 },
    );
  }
}
