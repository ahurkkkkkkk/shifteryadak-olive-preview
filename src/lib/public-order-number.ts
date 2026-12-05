// Author: @mabae / ahura
const digitMap: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/** Format only an existing public order number. Never derive one from an internal UUID. */
export function getPublicOrderNumber(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value !== "string" && typeof value !== "number") continue;
    const normalized = String(value)
      .replace(/[۰-۹٠-٩]/g, (digit) => digitMap[digit] ?? digit)
      .trim()
      .replace(/^#\s*/, "");
    if (!/^\d{1,5}$/.test(normalized) || Number(normalized) < 1) continue;
    return normalized.padStart(5, "0");
  }
  return null;
}
