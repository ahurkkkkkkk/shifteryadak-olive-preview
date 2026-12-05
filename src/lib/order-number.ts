// Author: @mabae / ahura
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function toEnglishDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(digit);
    return String(persianIndex >= 0 ? persianIndex : ARABIC_DIGITS.indexOf(digit));
  });
}

/**
 * Show the store's public order number without ever exposing the internal UUID.
 * Browser-only placeholder orders keep their existing SHF- reference.
 */
export function formatPublicOrderNumber(orderNumber?: unknown, fallbackId?: unknown): string {
  for (const value of [orderNumber, fallbackId]) {
    if (typeof value !== "string" && typeof value !== "number") continue;
    const candidate = toEnglishDigits(String(value).trim());
    if (/^\d{1,5}$/.test(candidate)) return candidate.padStart(5, "0");
    if (/^SHF-[A-Z0-9]+$/i.test(candidate)) return candidate;
  }
  return "در حال دریافت";
}
