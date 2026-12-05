// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { Check, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type DemoCartLine = { productId: string; quantity: number };

type DemoCartContextValue = {
  lines: DemoCartLine[];
  savedForLater: DemoCartLine[];
  wishlist: string[];
  compareIds: string[];
  hydrated: boolean;
  add: (productId: string, maxQuantity?: number) => void;
  setQuantity: (productId: string, quantity: number, maxQuantity?: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  moveToSavedForLater: (productId: string) => void;
  moveToActiveCart: (productId: string, maxQuantity?: number) => void;
  moveAllSavedToCart: () => void;
  removeSavedForLater: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  toggleCompare: (productId: string) => void;
};

const STORAGE_KEY = "shiftery-demo-cart-v1";
const SAVED_FOR_LATER_KEY = "shiftery-next-shopping-v1";
const WISHLIST_KEY = "shiftery-wishlist-v1";
const COMPARE_KEY = "shiftery-compare-v1";
const MAX_QTY = 999;

const DemoCartContext = createContext<DemoCartContextValue | null>(null);

function filterValidLines(value: unknown): DemoCartLine[] {
  if (!Array.isArray(value)) return [];
  const deduped = new Map<string, number>();
  for (const line of value) {
    if (
      line &&
      typeof line === "object" &&
      "productId" in line &&
      "quantity" in line &&
      typeof (line as { productId: unknown }).productId === "string" &&
      (line as { productId: string }).productId.trim().length > 0 &&
      typeof (line as { quantity: unknown }).quantity === "number" &&
      Number.isInteger((line as { quantity: number }).quantity) &&
      (line as { quantity: number }).quantity >= 1 &&
      (line as { quantity: number }).quantity <= MAX_QTY
    ) {
      const id = (line as { productId: string }).productId.trim();
      const qty = Math.max(1, Math.min(MAX_QTY, Math.trunc((line as { quantity: number }).quantity)));
      deduped.set(id, qty);
    }
  }
  return Array.from(deduped.entries()).map(([productId, quantity]) => ({ productId, quantity }));
}

function filterValidIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is string => typeof id === "string" && id.trim().length > 0);
}

// Union of two cart line lists, keeping the higher quantity per product.
function mergeCartLines(a: DemoCartLine[], b: DemoCartLine[]): DemoCartLine[] {
  const map = new Map<string, number>();
  for (const line of [...a, ...b]) {
    map.set(line.productId, Math.max(map.get(line.productId) ?? 0, line.quantity));
  }
  return Array.from(map.entries()).map(([productId, quantity]) => ({ productId, quantity }));
}

export function DemoCartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<DemoCartLine[]>([]);
  const [savedForLater, setSavedForLater] = useState<DemoCartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const nameCacheRef = useRef<Map<string, string>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const linesRef = useRef<DemoCartLine[]>([]);
  linesRef.current = lines;
  const savedRef = useRef<DemoCartLine[]>([]);
  savedRef.current = savedForLater;
  // Account cart sync: 'unknown' until the first server check, then guest/user.
  const authStateRef = useRef<"unknown" | "guest" | "user">("unknown");
  // Which account the browser cart currently mirrors. Used to isolate carts
  // between accounts on the same browser (Author: @mabae / ahura).
  const authPhoneRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);

  const triggerCartAddedToast = useCallback((productId: string) => {
    const cleanId = String(productId).trim();
    if (!cleanId) return;
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const cachedName = nameCacheRef.current.get(cleanId);
    setToastMessage(
      cachedName
        ? `«${cachedName}» به سبد خرید اضافه شد`
        : "کالا به سبد خرید اضافه شد",
    );
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3800);

    if (!cachedName) {
      void fetch(`/api/local/catalog/resolve?ids=${encodeURIComponent(cleanId)}`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const item = Array.isArray(data?.items) ? data.items[0] : null;
          if (item?.name) {
            nameCacheRef.current.set(cleanId, String(item.name));
            setToastMessage((prev) =>
              prev ? `«${String(item.name)}» به سبد خرید اضافه شد` : null,
            );
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    try {
      setLines(filterValidLines(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")));
      setSavedForLater(
        filterValidLines(JSON.parse(window.localStorage.getItem(SAVED_FOR_LATER_KEY) ?? "[]")),
      );
      setWishlist(
        filterValidIds(
          JSON.parse(window.localStorage.getItem(WISHLIST_KEY) ?? '["54773","54759","54770"]'),
        ),
      );
      setCompareIds(
        filterValidIds(
          JSON.parse(window.localStorage.getItem(COMPARE_KEY) ?? '["54773","54759"]'),
        ),
      );
    } catch {
      setLines([]);
      setSavedForLater([]);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    function syncFromEmbeddedStorefront(event: StorageEvent) {
      if (!event.newValue) return;
      try {
        if (event.key === STORAGE_KEY) {
          const nextLines = filterValidLines(JSON.parse(event.newValue));
          const prevLines = linesRef.current;
          for (const nextLine of nextLines) {
            const prevLine = prevLines.find((p) => p.productId === nextLine.productId);
            if (!prevLine || nextLine.quantity > prevLine.quantity) {
              triggerCartAddedToast(nextLine.productId);
              break;
            }
          }
          setLines(nextLines);
        } else if (event.key === SAVED_FOR_LATER_KEY) {
          setSavedForLater(filterValidLines(JSON.parse(event.newValue)));
        } else if (event.key === WISHLIST_KEY) {
          setWishlist(filterValidIds(JSON.parse(event.newValue)));
        } else if (event.key === COMPARE_KEY) {
          setCompareIds(filterValidIds(JSON.parse(event.newValue)));
        }
      } catch {
        // Ignore malformed updates from a same-origin embedded preview.
      }
    }
    function syncFromPostMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const payload = event.data as { type?: string; lines?: unknown } | null;
      if (!payload || payload.type !== "SHIFTER_CART_SYNC") return;
      try {
        const nextLines = filterValidLines(payload.lines);
        const prevLines = linesRef.current;
        for (const nextLine of nextLines) {
          const prevLine = prevLines.find((p) => p.productId === nextLine.productId);
          if (!prevLine || nextLine.quantity > prevLine.quantity) {
            triggerCartAddedToast(nextLine.productId);
            break;
          }
        }
        setLines(nextLines);
      } catch {
        // Ignore malformed postMessage payloads
      }
    }
    window.addEventListener("storage", syncFromEmbeddedStorefront);
    window.addEventListener("message", syncFromPostMessage);
    return () => {
      window.removeEventListener("storage", syncFromEmbeddedStorefront);
      window.removeEventListener("message", syncFromPostMessage);
    };
  }, [triggerCartAddedToast]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage errors
    }
  }, [hydrated, lines]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SAVED_FOR_LATER_KEY, JSON.stringify(savedForLater));
    } catch {
      // Ignore storage errors
    }
  }, [hydrated, savedForLater]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [hydrated, wishlist]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage errors
    }
  }, [hydrated, compareIds]);

  // Detect the signed-in account and reconcile the browser cart with the
  // server-side account cart. Guests keep using localStorage only.
  const syncWithServer = useCallback(async () => {
    try {
      const res = await fetch("/api/local/cart", { cache: "no-store" });
      if (!res.ok && res.status !== 401) return; // transient server issue: keep local
      const data = (await res.json()) as {
        authenticated?: boolean;
        phone?: string;
        lines?: unknown;
        savedForLater?: unknown;
      };
      if (data.authenticated) {
        const phone = typeof data.phone === "string" ? data.phone : "";
        const prevPhone = authPhoneRef.current;
        const wasUser = authStateRef.current === "user";
        authStateRef.current = "user";
        authPhoneRef.current = phone;
        if (!wasUser) {
          // Just signed in (or first load as a signed-in user): merge the
          // account cart with whatever is in this browser, then persist back.
          const mergedLines = mergeCartLines(linesRef.current, filterValidLines(data.lines));
          const mergedSaved = mergeCartLines(savedRef.current, filterValidLines(data.savedForLater));
          setLines(mergedLines);
          setSavedForLater(mergedSaved);
        } else if (prevPhone && phone && prevPhone !== phone) {
          // A DIFFERENT account signed in on this browser: adopt that
          // account's cart as-is. Never merge one customer's items into
          // another account (Author: @mabae / ahura).
          setLines(filterValidLines(data.lines));
          setSavedForLater(filterValidLines(data.savedForLater));
        }
      } else {
        const wasUser = authStateRef.current === "user";
        authStateRef.current = "guest";
        authPhoneRef.current = null;
        if (wasUser) {
          // Signed out: drop the account's items from this browser so they
          // never leak into the guest view or the next account that signs in
          // (Author: @mabae / ahura).
          setLines([]);
          setSavedForLater([]);
        }
      }
    } catch {
      // Offline / API restarting: keep the local cart untouched.
    }
  }, []);

  useEffect(() => {
    if (hydrated) void syncWithServer();
  }, [hydrated, syncWithServer]);

  useEffect(() => {
    const onFocus = () => void syncWithServer();
    const onAuthChanged = () => void syncWithServer();
    window.addEventListener("focus", onFocus);
    window.addEventListener("shiftery-auth-changed", onAuthChanged);
    const interval = window.setInterval(() => void syncWithServer(), 20000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("shiftery-auth-changed", onAuthChanged);
      window.clearInterval(interval);
    };
  }, [syncWithServer]);

  // Push cart changes to the account (debounced). Guests never hit the server.
  useEffect(() => {
    if (!hydrated) return;
    if (authStateRef.current !== "user") return;
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      void fetch("/api/local/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: linesRef.current, savedForLater: savedRef.current }),
      }).catch(() => {});
    }, 600);
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [hydrated, lines, savedForLater]);

  const value = useMemo<DemoCartContextValue>(
    () => ({
      lines,
      savedForLater,
      wishlist,
      compareIds,
      hydrated,
      add(productId, maxQuantity = MAX_QTY) {
        if (maxQuantity <= 0) return;
        const limit = Math.max(1, Math.min(MAX_QTY, Math.trunc(maxQuantity)));
        let didAdd = false;
        setLines((current) => {
          const existing = current.find((line) => line.productId === productId);
          if (!existing) {
            didAdd = true;
            return [...current, { productId, quantity: 1 }];
          }
          if (existing.quantity >= limit) return current;
          didAdd = true;
          return current.map((line) =>
            line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line,
          );
        });
        if (didAdd || !lines.some((l) => l.productId === productId && l.quantity >= limit)) {
          triggerCartAddedToast(productId);
        }
      },
      setQuantity(productId, quantity, maxQuantity = MAX_QTY) {
        if (maxQuantity <= 0) return;
        const cap = Math.max(1, Math.min(MAX_QTY, Math.trunc(maxQuantity)));
        const safeQuantity = Math.max(1, Math.min(cap, Math.trunc(quantity)));
        setLines((current) =>
          current.map((line) =>
            line.productId === productId ? { ...line, quantity: safeQuantity } : line,
          ),
        );
      },
      remove(productId) {
        setLines((current) => current.filter((line) => line.productId !== productId));
      },
      clear() {
        setLines([]);
      },
      moveToSavedForLater(productId) {
        const targetId = String(productId).trim();
        const item = lines.find((line) => line.productId === targetId);
        if (!item) return;
        const cleanQty = Math.max(1, Math.min(MAX_QTY, Math.trunc(item.quantity)));
        setLines((current) => current.filter((line) => line.productId !== targetId));
        setSavedForLater((saved) => {
          const exists = saved.find((s) => s.productId === targetId);
          if (exists) {
            return saved.map((s) =>
              s.productId === targetId ? { ...s, quantity: cleanQty } : s,
            );
          }
          return [...saved, { productId: targetId, quantity: cleanQty }];
        });
      },
      moveToActiveCart(productId, maxQuantity = MAX_QTY) {
        if (maxQuantity <= 0) return;
        const targetId = String(productId).trim();
        const item = savedForLater.find((s) => s.productId === targetId);
        if (!item) return;
        const cap = Math.max(1, Math.min(MAX_QTY, Math.trunc(maxQuantity)));
        const cleanQty = Math.max(1, Math.min(cap, Math.trunc(item.quantity)));
        setSavedForLater((saved) => saved.filter((s) => s.productId !== targetId));
        setLines((current) => {
          const exists = current.find((c) => c.productId === targetId);
          if (exists) {
            return current.map((c) =>
              c.productId === targetId ? { ...c, quantity: cleanQty } : c,
            );
          }
          return [...current, { productId: targetId, quantity: cleanQty }];
        });
        triggerCartAddedToast(targetId);
      },
      moveAllSavedToCart() {
        if (savedForLater.length === 0) return;
        const snapshot = savedForLater.map((item) => ({
          productId: String(item.productId).trim(),
          quantity: Math.max(1, Math.min(MAX_QTY, Math.trunc(item.quantity))),
        }));
        setSavedForLater([]);
        setLines((current) => {
          const next = [...current];
          for (const item of snapshot) {
            const idx = next.findIndex((c) => c.productId === item.productId);
            if (idx >= 0) {
              next[idx] = {
                ...next[idx],
                quantity: item.quantity,
              };
            } else {
              next.push(item);
            }
          }
          return next;
        });
        if (snapshot[0]) {
          triggerCartAddedToast(snapshot[0].productId);
        }
      },
      removeSavedForLater(productId) {
        setSavedForLater((saved) => saved.filter((s) => s.productId !== productId));
      },
      toggleWishlist(productId) {
        setWishlist((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
        );
      },
      toggleCompare(productId) {
        setCompareIds((prev) =>
          prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev.slice(-3), productId],
        );
      },
    }),
    [hydrated, lines, savedForLater, wishlist, compareIds, triggerCartAddedToast],
  );

  return (
    <DemoCartContext.Provider value={value}>
      {children}
      {toastMessage ? (
        <div
          className="shifter-futuristic-toast-popup"
          role="status"
          aria-live="polite"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            pointerEvents: "auto",
            zIndex: 99999,
          }}
        >
          <span className="shifter-toast-glow-icon">
            <Check size={16} />
          </span>
          <span>{toastMessage}</span>
          <Link
            href="/cart"
            onClick={() => setToastMessage(null)}
            style={{
              marginRight: "6px",
              padding: "5px 12px",
              borderRadius: "999px",
              background: "rgba(37, 99, 235, 0.28)",
              border: "1px solid rgba(96, 165, 250, 0.55)",
              color: "#749438",
              fontSize: "12px",
              fontWeight: 800,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            مشاهده سبد
          </Link>
          <button
            type="button"
            aria-label="بستن اعلان"
            onClick={() => setToastMessage(null)}
            style={{
              background: "transparent",
              border: "none",
              color: "rgba(255,255,255,0.65)",
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              padding: "2px",
            }}
          >
            <X size={14} />
          </button>
        </div>
      ) : null}
    </DemoCartContext.Provider>
  );
}

export function useDemoCart() {
  const context = useContext(DemoCartContext);
  if (!context) throw new Error("useDemoCart must be used inside DemoCartProvider");
  return context;
}
