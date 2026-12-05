// Author: @mabae / ahura
"use client";

import { useMemo, useState } from "react";
import { useDemoCart } from "../../cart/cart-context";

type Variation = {
  id: string;
  options: Record<string, string>;
  priceToman: number;
  regularPriceToman?: number;
  stockStatus: string;
  quantity: number;
  sku?: string;
  imageUrl?: string;
};

const formatFa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default function VariationBuyBox({
  productId,
  basePriceToman,
  variations,
}: {
  productId: string;
  basePriceToman: number;
  variations: Variation[];
}) {
  const { add, lines, hydrated } = useDemoCart();
  const axes = useMemo(() => {
    const names: string[] = [];
    for (const v of variations) {
      for (const k of Object.keys(v.options || {})) {
        if (!names.includes(k)) names.push(k);
      }
    }
    return names.map((name) => ({
      name,
      values: Array.from(
        new Set(variations.map((v) => (v.options || {})[name]).filter(Boolean)),
      ),
    }));
  }, [variations]);

  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const a of axes) init[a.name] = a.values[0] ?? "";
    return init;
  });

  const chosen = useMemo(
    () =>
      variations.find((v) =>
        axes.every((a) => (v.options || {})[a.name] === selected[a.name]),
      ) ?? null,
    [variations, axes, selected],
  );

  const price = chosen ? chosen.priceToman : basePriceToman;
  const inStock = chosen
    ? chosen.stockStatus === "in_stock" && chosen.priceToman > 0
    : false;
  const maxQty = chosen && chosen.quantity > 0 ? chosen.quantity : 999;
  const compositeId = chosen ? `${productId}::${chosen.id}` : productId;
  const currentQty = lines.find((l) => l.productId === compositeId)?.quantity ?? 0;

  return (
    <div style={{ display: "grid", gap: "0.7rem" }}>
      {axes.map((a) => (
        <label key={a.name} style={{ display: "grid", gap: "0.25rem", fontSize: "0.85rem" }}>
          <span style={{ color: "#5b6554", fontWeight: 700 }}>{a.name}</span>
          <select
            value={selected[a.name] ?? ""}
            onChange={(e) => setSelected((s) => ({ ...s, [a.name]: e.target.value }))}
            style={{ padding: "0.45rem 0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }}
          >
            {a.values.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </label>
      ))}

      <div>
        <span style={{ display: "block", fontSize: "0.82rem", color: "#5b6554" }}>
          قیمت مصرف‌کننده
        </span>
        <strong style={{ fontSize: "1.55rem", fontWeight: 900, color: inStock ? "#334420" : "#94a3b8" }}>
          {inStock ? `${formatFa(price)} تومان` : "ناموجود"}
        </strong>
      </div>

      <button
        type="button"
        className="demo-button shifter-cool-btn"
        disabled={!hydrated || !inStock || !chosen}
        onClick={() => {
          if (!inStock || !chosen) return;
          add(compositeId, maxQty);
        }}
      >
        {currentQty > 0 ? `افزودن مجدد (${formatFa(currentQty)})` : "افزودن به سبد"}
      </button>
    </div>
  );
}