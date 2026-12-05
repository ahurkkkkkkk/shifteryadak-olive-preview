// Author: @mabae / ahura
// Shared country-of-origin list for the admin selector and storefront flags.
// Add a new entry here to extend every selector/display at once.
export interface CountryOption {
  label: string;
  flag: string;
}

export const COUNTRIES: CountryOption[] = [
  { label: "چین", flag: "🇨🇳" },
  { label: "ژاپن", flag: "🇯🇵" },
  { label: "تایلند", flag: "🇹🇭" },
  { label: "اندونزی", flag: "🇮🇩" },
  { label: "ایران", flag: "🇮🇷" },
  { label: "هند", flag: "🇮🇳" },
  { label: "کره جنوبی", flag: "🇰🇷" },
  { label: "ترکیه", flag: "🇹🇷" },
  { label: "آلمان", flag: "🇩🇪" },
  { label: "ایتالیا", flag: "🇮🇹" },
];

export function countryFlag(label: string): string {
  const hit = COUNTRIES.find((c) => c.label === label.trim());
  return hit ? hit.flag : "🌍";
}

export function countryDisplay(label: string): string {
  const clean = (label ?? "").trim();
  if (!clean) return "";
  return `${countryFlag(clean)} ${clean}`;
}