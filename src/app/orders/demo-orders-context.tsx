// Author: @mabae / ahura
"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type DemoOrderItem = {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPriceToman: number;
};

export type DemoDelivery = {
  recipientName: string;
  phone: string;
  nationalCode?: string;
  province: string;
  city: string;
  postalCode: string;
  address: string;
  /** Official postal codes (Tapin) + map-pin coordinates. */
  provinceCode?: number | null;
  cityCode?: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

export const RESERVATION_WINDOW_MS = 30 * 60 * 1000;

export type DemoOrder = {
  id: string;
  orderNumber?: string;
  createdAt: string;
  createdAtMs?: number;
  reservationExpiresAtMs?: number;
  stockReserved?: boolean;
  status: string;
  payment: string;
  shippingMethod: string;
  items: DemoOrderItem[];
  totalToman: number;
  customer: string;
  delivery?: DemoDelivery;
  paymentMethod?: string;
  shippingCostToman?: number;
  persistenceMode?: "browser" | "local-api";
};

type NewDemoOrder = Omit<DemoOrder, "id" | "createdAt" | "status" | "payment" | "customer"> & {
  delivery: DemoDelivery;
  paymentMethod: string;
  shippingCostToman: number;
};

type DemoOrdersContextValue = {
  orders: DemoOrder[];
  hydrated: boolean;
  createOrder: (order: NewDemoOrder) => DemoOrder;
  acceptOrder: (order: DemoOrder) => void;
  completeOrderPayment: (orderId: string) => void;
};

const STORAGE_KEY = "shiftery-demo-orders-v1";
const ORDER_ACTIVE_PREFIXES = [
  "/account",
  "/checkout",
  "/order-confirmation",
  "/payment-result",
  "/order-tracking",
  "/admin",
];

const DemoOrdersContext = createContext<DemoOrdersContextValue | null>(null);

function isOrderActivePath(pathname: string): boolean {
  return ORDER_ACTIVE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function DemoOrdersProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const shouldSyncServerOrders = isOrderActivePath(pathname);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        setOrders(
          stored
            .filter(
              (order): order is DemoOrder =>
                !!order &&
                typeof order.id === "string" &&
                Array.isArray(order.items) &&
                typeof order.totalToman === "number",
            )
            .slice(0, 50),
        );
      }
    } catch {
      setOrders([]);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !shouldSyncServerOrders) return;

    const refresh = async () => {
      try {
        const response = await fetch("/api/local/orders", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (!Array.isArray(payload?.items)) return;
        const persisted = payload.items
          .filter(
            (order: unknown): order is DemoOrder =>
              !!order &&
              typeof order === "object" &&
              typeof (order as DemoOrder).id === "string" &&
              Array.isArray((order as DemoOrder).items) &&
              typeof (order as DemoOrder).totalToman === "number",
          )
          .map((order: DemoOrder) => ({ ...order, persistenceMode: "local-api" as const }));
        if (persisted.length) {
          setOrders((current) => {
            const merged = [
              ...persisted,
              ...current.filter(
                (order) => !persisted.some((item: DemoOrder) => item.id === order.id),
              ),
            ];
            return merged.slice(0, 50);
          });
        }
      } catch {
        // Keep displaying the last server snapshot until the API is available again.
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), 15_000);
    return () => window.clearInterval(interval);
  }, [hydrated, shouldSyncServerOrders]);

  useEffect(() => {
    function syncLocalOrders(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue);
        if (Array.isArray(value)) {
          setOrders(
            value
              .filter(
                (order): order is DemoOrder =>
                  !!order &&
                  typeof order.id === "string" &&
                  Array.isArray(order.items) &&
                  typeof order.totalToman === "number",
              )
              .slice(0, 50),
          );
        }
      } catch {
        // Ignore malformed updates from another local preview tab.
      }
    }

    window.addEventListener("storage", syncLocalOrders);
    return () => window.removeEventListener("storage", syncLocalOrders);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Keep the local walkthrough usable if browser storage is unavailable.
    }
  }, [hydrated, orders]);

  const value = useMemo<DemoOrdersContextValue>(
    () => ({
      orders,
      hydrated,
      createOrder(input) {
        const now = Date.now();
        const order: DemoOrder = {
          ...input,
          id: "SHF-" + now.toString(36).toUpperCase(),
          createdAt: new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
            new Date(now),
          ),
          status: "در انتظار پرداخت",
          payment: input.paymentMethod,
          customer: input.delivery.recipientName || "مشتری شیفتر یدک",
          persistenceMode: "browser",
        };
        setOrders((current) =>
          [order, ...current.filter((item) => item.id !== order.id)].slice(0, 50),
        );
        return order;
      },
      acceptOrder(order) {
        setOrders((current) =>
          [order, ...current.filter((item) => item.id !== order.id)].slice(0, 50),
        );
      },
      completeOrderPayment(orderId) {
        setOrders((current) =>
          current.map((item) =>
            item.id === orderId
              ? {
                  ...item,
                  status: "در حال پردازش انبار (پرداخت تاییدشده)",
                }
              : item,
          ),
        );
      },
    }),
    [hydrated, orders],
  );

  return <DemoOrdersContext.Provider value={value}>{children}</DemoOrdersContext.Provider>;
}

export function useDemoOrders() {
  const context = useContext(DemoOrdersContext);
  if (!context) throw new Error("useDemoOrders must be used inside DemoOrdersProvider");
  return context;
}
