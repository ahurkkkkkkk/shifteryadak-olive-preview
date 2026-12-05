// Author: @mabae / ahura
"use client";

import { useEffect } from "react";
import { AUTH_STORAGE_KEY, type AuthenticatedUserSession } from "@/app/account/account-experience";

export const VISITED_PARTS_STORAGE_KEY = "shiftery-visited-parts-v1";
const RECENT_VISIT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type LocalVisitedPart = {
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

export function ProductVisitTracker({
  product,
}: {
  product: {
    id: string;
    slug: string;
    name: string;
    sku: string;
    priceToman: number;
    imageUrl?: string;
    category?: string;
  };
}) {
  useEffect(() => {
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      let nowFa = "امروز";
      try {
        nowFa = new Intl.DateTimeFormat("fa-IR", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(now);
      } catch {}

      const cutoff = now.getTime() - RECENT_VISIT_WINDOW_MS;
      const existingRaw = localStorage.getItem(VISITED_PARTS_STORAGE_KEY);
      const existing: LocalVisitedPart[] = existingRaw ? JSON.parse(existingRaw) : [];
      const validExisting = Array.isArray(existing)
        ? existing.filter((item) => {
            const ts = Date.parse(item?.visitedAt || "");
            return Number.isNaN(ts) || ts >= cutoff;
          })
        : [];

      const nextRecord: LocalVisitedPart = {
        id: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        priceToman: product.priceToman,
        imageUrl: product.imageUrl,
        category: product.category,
        visitedAt: nowIso,
        visitedAtFa: nowFa,
      };

      const merged = [
        nextRecord,
        ...validExisting.filter((v) => v.id !== product.id && v.slug !== product.slug),
      ].slice(0, 200);
      localStorage.setItem(VISITED_PARTS_STORAGE_KEY, JSON.stringify(merged));

      // Also sync recent visit activity to the admin customer overview.
      let phone = "مهمان-مرورگر";
      let customerName = "بازدیدکننده آنلاین";
      try {
        const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
        if (rawAuth) {
          const parsedAuth = JSON.parse(rawAuth) as AuthenticatedUserSession;
          if (parsedAuth?.phone) phone = parsedAuth.phone;
          if (parsedAuth?.fullName) customerName = parsedAuth.fullName;
        }
      } catch {}

      void fetch("/api/local/customer-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "visit",
          phone,
          customerName,
          product: nextRecord,
        }),
      }).catch(() => {});
    } catch {}
  }, [product]);

  return null;
}
