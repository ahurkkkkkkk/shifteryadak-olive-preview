// Author: @mabae / ahura
"use client";

import { useState } from "react";

const demoProductImages: Record<string, string> = {
  "DEMO-HOME-53092": "/products/53092.png",
  "DEMO-HOME-55933": "/products/55933.png",
  "DEMO-HOME-53094": "/products/53094.png",
  "DEMO-HOME-55857": "/products/55857.png",
  "DEMO-HOME-53513": "/products/53513.png",
  "DEMO-HOME-55932": "/products/55932.png",
  "DEMO-HOME-44852": "/products/44852.png",
  "DEMO-HOME-53091": "/products/53091.png",
  "DEMO-CHAIN-001": "/products/53092.png",
  "DEMO-BRAKE-002": "/products/53513.png",
  "DEMO-GLOVE-004": "/products/55857.png",
  "DEMO-PLUG-005": "/products/53094.png",
  "DEMO-HELMET-006": "/products/55932.png",
  "DEMO-HELMET-008": "/products/55933.png",
};

function resolveImageUrl(sku: string, imageUrl?: string): string {
  if (demoProductImages[sku]) return demoProductImages[sku];
  if (!imageUrl || imageUrl === "/shiftery-logo.png") return "/shiftery-logo.png";
  if (imageUrl.startsWith("/wp-content/uploads/")) {
    return `https://shifteryadak.ir${imageUrl}`;
  }
  return imageUrl;
}

export default function ProductArt({
  sku,
  category,
  imageUrl,
  alt = "",
  className = "",
}: {
  sku: string;
  category?: string;
  imageUrl?: string;
  alt?: string;
  className?: string;
}) {
  const initialSrc = resolveImageUrl(sku, imageUrl);
  const [failed, setFailed] = useState(false);
  const isFallbackLogo = failed || initialSrc === "/shiftery-logo.png";
  const resolvedAlt =
    alt.trim() ||
    (category?.trim() ? `تصویر قطعه ${category.trim()} در شیفتر یدک` : "تصویر قطعه موتورسیکلت شیفتر یدک");

  return (
    <div
      className={`demo-product-art shifter-product-art-frame ${className}`}
      data-has-image={!isFallbackLogo}
    >
      {!isFallbackLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={initialSrc}
          alt={resolvedAlt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="demo-product-art-image"
        />
      ) : (
        <div className="shifter-product-art-fallback">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/shiftery-logo.png"
            alt={resolvedAlt}
            className="shifter-product-art-mark"
          />
        </div>
      )}
    </div>
  );
}
