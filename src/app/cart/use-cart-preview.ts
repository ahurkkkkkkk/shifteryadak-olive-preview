// Author: @mabae / ahura
"use client";

import { useEffect, useMemo, useState } from "react";
import type { CartPreviewRequest, CartPreviewResponse, DemoProduct } from "@shiftery/contracts";
import type { DemoCartLine } from "./cart-context";

type PreviewStatus = "waiting" | "checking" | "rust" | "offline" | "rejected";

type ExtendedPreviewLine = CartPreviewResponse["lines"][number] & {
  product?: DemoProduct;
};

type ExtendedCartPreviewResponse = Omit<CartPreviewResponse, "lines"> & {
  lines: ExtendedPreviewLine[];
  subtotalToman?: number;
  lotDiscountToman?: number;
  loyaltyPointsEarned?: number;
};

type PreviewState = {
  key: string;
  status: Exclude<PreviewStatus, "waiting">;
  response?: ExtendedCartPreviewResponse;
  message?: string;
};

const formatInteger = (value: number) => Number.isSafeInteger(value) && value >= 0;

function isMatchingQuote(
  value: unknown,
  request: CartPreviewRequest,
  productById: Map<string, DemoProduct>,
): value is ExtendedCartPreviewResponse {
  if (!value || typeof value !== "object") return false;
  const quote = value as Partial<ExtendedCartPreviewResponse> & {
    mode?: string;
    lotDiscountToman?: number;
    subtotalToman?: number;
    loyaltyPointsEarned?: number;
  };
  if (
    (quote.mode !== "live" &&
      quote.mode !== "synthetic-demo" &&
      quote.mode !== "local-sandbox-ported") ||
    typeof quote.persisted !== "boolean" ||
    typeof quote.checkout_enabled !== "boolean"
  ) {
    return false;
  }
  if (
    !Array.isArray(quote.lines) ||
    typeof quote.totalToman !== "number" ||
    !formatInteger(quote.totalToman)
  ) {
    return false;
  }

  const requested = new Map(request.items.map((item) => [item.productId, item.quantity]));
  const quoted = new Map<string, number>();
  let lineTotal = 0;
  for (const line of quote.lines) {
    if (
      !line ||
      typeof line.productId !== "string" ||
      !formatInteger(line.quantity) ||
      !formatInteger(line.lineTotalToman)
    ) {
      return false;
    }
    if (quoted.has(line.productId)) {
      return false;
    }
    quoted.set(line.productId, line.quantity);
    lineTotal += line.lineTotalToman;
  }

  const lotDisc = typeof quote.lotDiscountToman === "number" ? quote.lotDiscountToman : 0;
  return (
    quoted.size === requested.size &&
    (lineTotal === quote.totalToman || lineTotal - lotDisc === quote.totalToman)
  );
}

export function useCartPreview(
  products: DemoProduct[],
  lines: DemoCartLine[],
  enabled: boolean,
) {
  const [dynamicProducts, setDynamicProducts] = useState<DemoProduct[]>([]);
  const [resolvedAttemptedIds, setResolvedAttemptedIds] = useState<Set<string>>(new Set());
  const [resolvingIds, setResolvingIds] = useState(false);

  const productById = useMemo(() => {
    const map = new Map<string, DemoProduct>();
    for (const product of products) {
      map.set(product.id, product);
    }
    for (const product of dynamicProducts) {
      map.set(product.id, product);
    }
    return map;
  }, [products, dynamicProducts]);

  // Resolve any cart or saved-for-later product IDs that are not yet in our local map
  useEffect(() => {
    if (!enabled || lines.length === 0) return;
    const missingIds = lines
      .map((line) => line.productId)
      .filter(
        (id) =>
          !products.some((p) => p.id === id) &&
          !dynamicProducts.some((p) => p.id === id) &&
          !resolvedAttemptedIds.has(id),
      );
    if (missingIds.length === 0) return;

    let cancelled = false;
    setResolvingIds(true);
    void (async () => {
      try {
        const res = await fetch("/api/local/catalog/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: missingIds }),
          cache: "no-store",
        });
        if (cancelled) return;
        setResolvedAttemptedIds((prev) => {
          const next = new Set(prev);
          for (const id of missingIds) next.add(id);
          return next;
        });
        if (!res.ok) return;
        const data = (await res.json()) as { products?: DemoProduct[]; items?: DemoProduct[] };
        const list = Array.isArray(data.products)
          ? data.products
          : Array.isArray(data.items)
            ? data.items
            : [];
        if (!cancelled && list.length > 0) {
          setDynamicProducts((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            const next = [...prev];
            for (const item of list) {
              if (!existing.has(item.id)) {
                existing.add(item.id);
                next.push(item);
              }
            }
            return next;
          });
        }
      } catch {
        // Ignore network errors cleanly
      } finally {
        if (!cancelled) {
          setResolvedAttemptedIds((prev) => {
            const next = new Set(prev);
            for (const id of missingIds) next.add(id);
            return next;
          });
          setResolvingIds(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, lines, products, dynamicProducts, resolvedAttemptedIds]);

  const request = useMemo<CartPreviewRequest>(
    () => ({ items: lines.map(({ productId, quantity }) => ({ productId, quantity })) }),
    [lines],
  );
  const key = useMemo(() => JSON.stringify(request.items), [request]);
  const localLines = useMemo(
    () =>
      lines.flatMap((line) => {
        const product = productById.get(line.productId);
        return product ? [{ product, quantity: line.quantity }] : [];
      }),
    [lines, productById],
  );
  const localTotal = useMemo(
    () => localLines.reduce((total, line) => total + line.product.priceToman * line.quantity, 0),
    [localLines],
  );
  const [state, setState] = useState<PreviewState | null>(null);
  const stateMatches = state?.key === key;
  const status: PreviewStatus = !enabled
    ? "waiting"
    : !stateMatches
      ? request.items.length
        ? "checking"
        : "rust"
      : state.status;
  const response = stateMatches && state?.status === "rust" ? state.response : undefined;

  useEffect(() => {
    if (!enabled || request.items.length === 0) {
      setState({
        key,
        status: "rust",
        response: {
          mode: "live",
          persisted: false,
          checkout_enabled: false,
          lines: [],
          totalToman: 0,
        },
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setState((current) =>
      current?.key === key
        ? current
        : { key, status: "checking", message: "در حال بروزرسانی جمع سبد خرید" },
    );

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await fetch("/api/local/cart/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            cache: "no-store",
            signal: controller.signal,
          });
          const payload: unknown = await result.json().catch(() => null);
          if (cancelled) return;

          if (result.ok && isMatchingQuote(payload, request, productById)) {
            const newProducts = payload.lines
              .map((l) => (l.product ? { ...l.product, id: l.productId } : undefined))
              .filter((p): p is DemoProduct => Boolean(p));
            if (newProducts.length > 0) {
              setDynamicProducts((prev) => {
                const map = new Map(prev.map((p) => [p.id, p]));
                for (const p of newProducts) {
                  map.set(p.id, p);
                }
                return Array.from(map.values());
              });
            }
            setState({ key, status: "rust", response: payload });
            return;
          }

          setState({
            key,
            status: "offline",
            message: "",
          });
          return;
        } catch {
          if (!cancelled) {
            setState({
              key,
              status: "offline",
              message: "",
            });
          }
        }
      })();
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, key, productById, request]);

  const quoteLines = useMemo(
    () => new Map((response?.lines ?? []).map((line) => [line.productId, line])),
    [response],
  );
  const allowCheckout = status === "rust" || status === "offline";

  const localTotalQuantity = useMemo(
    () => localLines.reduce((sum, line) => sum + line.quantity, 0),
    [localLines],
  );
  const localLotDiscount = useMemo(
    () => (localTotalQuantity >= 3 ? Math.floor((localTotal * 5) / 100 / 1000) * 1000 : 0),
    [localTotal, localTotalQuantity],
  );

  return {
    status,
    resolvingIds,
    resolvedAttemptedIds,
    message: stateMatches
      ? state?.message
      : status === "checking"
        ? "در حال بروزرسانی جمع سبد خرید"
        : "",
    subtotalToman: response?.subtotalToman ?? response?.totalToman ?? localTotal,
    lotDiscountToman: 0,
    totalToman: response?.totalToman ?? response?.subtotalToman ?? localTotal,
    loyaltyPointsEarned:
      response?.loyaltyPointsEarned ??
      Math.max(1, Math.floor(localTotal / 100_000)),
    lineTotalToman(productId: string, quantity: number) {
      return (
        quoteLines.get(productId)?.lineTotalToman ??
        (productById.get(productId)?.priceToman ?? 0) * quantity
      );
    },
    allowCheckout,
    productById,
    source: response ? ("rust-api" as const) : ("local-fixture" as const),
  };
}
