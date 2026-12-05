// Author: @mabae / ahura
/**
 * Pillars 15, 27, 28, 29, 30:
 * Shared Persian Text Normalization, Homophone-Weighted Damerau-Levenshtein,
 * ISIRI-9147 <-> US QWERTY Keyboard Layout Swap, Finglish Transliteration, and Space Repair.
 */

export type SearchCorrectionInfo = {
  original: string;
  corrected: string;
  reason: "typo" | "layout" | "finglish" | "spacing";
  reasonLabel: string;
  confidence: number;
  autoApplied: boolean;
  suggestions: string[];
};

export function normalizePersianQuery(raw?: string): string {
  if (!raw) return "";
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const arabicDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  let out = "";
  for (const ch of raw) {
    const pIdx = persianDigits.indexOf(ch);
    const aIdx = arabicDigits.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else if (ch === "ي") out += "ی";
    else if (ch === "ك") out += "ک";
    else if (ch === "ۀ" || ch === "ة") out += "ه";
    else if (ch === "ؤ") out += "و";
    else if (ch === "ـ") continue;
    else if (ch === "\u200c" || ch === "\u200d") out += " ";
    else out += ch;
  }
  return out.toLowerCase().replace(/\s+/g, " ").trim();
}

const EN_TO_FA_KEYMAP: Record<string, string> = {
  q: "ض",
  w: "ص",
  e: "ث",
  r: "ق",
  t: "ف",
  y: "غ",
  u: "ع",
  i: "ه",
  o: "خ",
  p: "ح",
  "[": "ج",
  "]": "چ",
  "\\": "پ",
  a: "ش",
  s: "س",
  d: "ی",
  f: "ب",
  g: "ل",
  h: "ا",
  j: "ت",
  k: "ن",
  l: "م",
  ";": "ک",
  "'": "گ",
  z: "ظ",
  x: "ط",
  c: "ز",
  v: "ر",
  b: "ذ",
  n: "د",
  m: "پ",
  ",": "و",
};

const FA_TO_EN_KEYMAP: Record<string, string> = {
  ض: "q",
  ص: "w",
  ث: "e",
  ق: "r",
  ف: "t",
  غ: "y",
  ع: "u",
  ه: "i",
  خ: "o",
  ح: "p",
  ج: "[",
  چ: "]",
  ش: "a",
  س: "s",
  ی: "d",
  ي: "d",
  ب: "f",
  ل: "g",
  ا: "h",
  آ: "h",
  ت: "j",
  ن: "k",
  م: "l",
  ک: ";",
  ك: ";",
  گ: "'",
  ظ: "z",
  ط: "x",
  ز: "c",
  ر: "v",
  ذ: "b",
  د: "n",
  پ: "m",
  ئ: "m",
  و: ",",
};

export function swapEnToFaLayout(input: string): string {
  let out = "";
  for (const ch of input) {
    const mapped = EN_TO_FA_KEYMAP[ch.toLowerCase()];
    out += mapped ?? ch;
  }
  return normalizePersianQuery(out);
}

export function swapFaToEnLayout(input: string): string {
  let out = "";
  for (const ch of input) {
    const mapped = FA_TO_EN_KEYMAP[ch];
    out += mapped ?? ch;
  }
  return normalizePersianQuery(out);
}

const JOINED_COMPOUNDS: Array<[string, string]> = [
  ["لنتترمز", "لنت ترمز"],
  ["دیسکترمز", "دیسک ترمز"],
  ["پمپترمز", "پمپ ترمز"],
  ["کمکفنر", "کمک فنر"],
  ["صفحهکلاچ", "صفحه کلاچ"],
  ["سیمکلاچ", "سیم کلاچ"],
  ["سیمگاز", "سیم گاز"],
  ["سیمترمز", "سیم ترمز"],
  ["فیلترهوا", "فیلتر هوا"],
  ["فیلترروغن", "فیلتر روغن"],
  ["فیلتربنزین", "فیلتر بنزین"],
  ["کاسهنمد", "کاسه نمد"],
  ["چرخدنده", "چرخ دنده"],
  ["زنجیرچرخ", "زنجیر چرخ"],
  ["هونداکلیک", "هوندا کلیک"],
  ["باجاجپالس", "باجاج پالس"],
  ["کلاهایمنی", "کلاه ایمنی"],
  ["روغنموتور", "روغن موتور"],
];

export function repairJoinedPersianTokens(normQ: string): string {
  let res = normQ;
  for (const [joined, split] of JOINED_COMPOUNDS) {
    if (res.includes(joined)) {
      res = res.replaceAll(joined, split);
    }
  }
  res = res
    .replaceAll("cg-125", "cg125")
    .replaceAll("cg 125", "cg125")
    .replaceAll("سی جی 125", "cg125")
    .replaceAll("سیجی125", "cg125");
  return normalizePersianQuery(res);
}

const FINGLISH_MAP: Record<string, string> = {
  lent: "لنت",
  lnt: "لنت",
  tormoz: "ترمز",
  trmz: "ترمز",
  brake: "ترمز",
  pad: "لنت",
  disk: "دیسک",
  disc: "دیسک",
  zanjir: "زنجیر",
  znjir: "زنجیر",
  chain: "زنجیر",
  khorshidi: "خورشیدی",
  sprocket: "خورشیدی",
  kelach: "کلاچ",
  klach: "کلاچ",
  clutch: "کلاچ",
  tasmeh: "تسمه",
  tasme: "تسمه",
  belt: "تسمه",
  sham: "شمع",
  shame: "شمع",
  spark: "شمع",
  roghan: "روغن",
  roghn: "روغن",
  oil: "روغن",
  komak: "کمک",
  fanar: "فنر",
  batri: "باتری",
  bateri: "باتری",
  battery: "باتری",
  lastik: "لاستیک",
  tire: "لاستیک",
  tyre: "لاستیک",
  filter: "فیلتر",
  cheragh: "چراغ",
  ayeneh: "آینه",
  ayene: "آینه",
  mirror: "آینه",
  kolah: "کلاه",
  helmet: "کلاه",
  dastkesh: "دستکش",
  gloves: "دستکش",
  silandr: "سیلندر",
  piston: "پیستون",
  karborator: "کاربراتور",
  injector: "انژکتور",
  bobin: "بوبین",
  stator: "استاتور",
  start: "استارت",
  charjer: "شارژر",
  blbering: "بلبرینگ",
  bolbering: "بلبرینگ",
  palsar: "پالس",
  polsar: "پالس",
  pulsar: "پالس",
  apachi: "آپاچی",
  apache: "آپاچی",
  kelik: "کلیک",
  clik: "کلیک",
  click: "کلیک",
  beneli: "بنلی",
  benelli: "بنلی",
  honda: "هوندا",
  yamaha: "یاماها",
  kavir: "کویر",
  jelo: "جلو",
  aghab: "عقب",
};

export function transliterateFinglishTokens(normQ: string): string | null {
  const tokens = normQ.split(" ").filter(Boolean);
  if (tokens.length === 0) return null;
  let changed = false;
  const out = tokens.map((tok) => {
    const mapped = FINGLISH_MAP[tok];
    if (mapped && mapped !== tok) {
      changed = true;
      return mapped;
    }
    return tok;
  });
  return changed ? out.join(" ") : null;
}

function homophoneGroup(ch: string): number {
  if ("زذضظ".includes(ch)) return 1;
  if ("سصث".includes(ch)) return 2;
  if ("تط".includes(ch)) return 3;
  if ("هح".includes(ch)) return 4;
  if ("قغ".includes(ch)) return 5;
  if ("اآعأإ".includes(ch)) return 6;
  if ("یئي".includes(ch)) return 7;
  if ("وؤ".includes(ch)) return 8;
  if ("بپ".includes(ch)) return 9;
  if ("کگ".includes(ch)) return 10;
  if ("جچ".includes(ch)) return 11;
  return 0;
}

export function persianDamerauLevenshtein(a: string, b: string): number {
  const aChars = Array.from(a);
  const bChars = Array.from(b);
  const m = aChars.length;
  const n = bChars.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const width = n + 1;
  const dp = new Float64Array((m + 1) * width);
  for (let i = 0; i <= m; i++) dp[i * width] = i;
  for (let j = 0; j <= n; j++) dp[j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const ca = aChars[i - 1];
      const cb = bChars[j - 1];
      let subCost = 1.0;
      if (ca === cb) {
        subCost = 0.0;
      } else {
        const ga = homophoneGroup(ca);
        const gb = homophoneGroup(cb);
        if (ga > 0 && ga === gb) subCost = 0.35;
      }

      let best = Math.min(
        dp[(i - 1) * width + j] + 1.0,
        dp[i * width + (j - 1)] + 1.0,
        dp[(i - 1) * width + (j - 1)] + subCost,
      );

      if (i > 1 && j > 1 && ca === bChars[j - 2] && aChars[i - 2] === cb) {
        best = Math.min(best, dp[(i - 2) * width + (j - 2)] + 0.75);
      }
      dp[i * width + j] = best;
    }
  }
  return dp[m * width + n];
}

const CORE_PERSIAN_VOCAB: Array<[string, number]> = [
  ["لنت", 120],
  ["ترمز", 120],
  ["جلو", 100],
  ["عقب", 100],
  ["زنجیر", 95],
  ["خورشیدی", 90],
  ["کلاچ", 95],
  ["صفحه", 85],
  ["تسمه", 85],
  ["شمع", 95],
  ["روغن", 90],
  ["فیلتر", 90],
  ["هوا", 80],
  ["کمک", 85],
  ["فنر", 80],
  ["باتری", 85],
  ["دیسک", 85],
  ["سیلندر", 80],
  ["پیستون", 80],
  ["سوپاپ", 75],
  ["کاربراتور", 75],
  ["انژکتور", 75],
  ["بلبرینگ", 75],
  ["کاسه", 70],
  ["نمد", 70],
  ["واشر", 70],
  ["بوبین", 70],
  ["ترانزیستور", 70],
  ["شارژر", 70],
  ["استارت", 75],
  ["چراغ", 80],
  ["راهنما", 75],
  ["آینه", 80],
  ["فلاپ", 75],
  ["فرمان", 70],
  ["کیلومتر", 70],
  ["اگزوز", 75],
  ["لاستیک", 85],
  ["تیوب", 75],
  ["رینگ", 75],
  ["کلاه", 90],
  ["ایمنی", 85],
  ["کاسکت", 80],
  ["دستکش", 85],
  ["کاپشن", 80],
  ["پروتکتور", 75],
  ["قفل", 75],
  ["طلق", 75],
  ["هوندا", 120],
  ["کلیک", 110],
  ["پالس", 105],
  ["آپاچی", 105],
  ["بنلی", 105],
  ["یاماها", 100],
  ["باجاج", 95],
  ["کویر", 95],
  ["سرامیکی", 80],
  ["اصلی", 80],
  ["چرخ", 75],
  ["دنده", 75],
  ["سیم", 80],
  ["گاز", 75],
];

export function analyzeAndCorrectSearchQuery(
  rawQuery: string,
  originalHitCount: number,
): SearchCorrectionInfo | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  const norm = normalizePersianQuery(trimmed);
  const vocab = new Map<string, number>(CORE_PERSIAN_VOCAB);

  // 1. Joined-word space repair
  const spaceRepaired = repairJoinedPersianTokens(norm);
  if (spaceRepaired !== norm) {
    return {
      original: trimmed,
      corrected: spaceRepaired,
      reason: "spacing",
      reasonLabel: "اصلاح فاصله بین کلمات",
      confidence: 0.96,
      autoApplied: originalHitCount === 0,
      suggestions: [spaceRepaired, "لنت ترمز جلو", "زنجیر و چرخ دنده"],
    };
  }

  // 2. Finglish or Wrong Keyboard Layout
  const hasAsciiAlpha = /[a-zA-Z]/.test(trimmed);
  const hasPersian = /[\u0600-\u06FF]/.test(trimmed);

  if (hasAsciiAlpha) {
    const finglishFixed = transliterateFinglishTokens(norm);
    if (finglishFixed && finglishFixed !== norm) {
      return {
        original: trimmed,
        corrected: finglishFixed,
        reason: "finglish",
        reasonLabel: "تبدیل هوشمند فینگلیش به فارسی",
        confidence: 0.94,
        autoApplied: originalHitCount === 0,
        suggestions: [finglishFixed, "لنت ترمز هوندا کلیک", "شمع موتور"],
      };
    }

    const faSwapped = swapEnToFaLayout(trimmed);
    const faTokens = faSwapped.split(" ").filter(Boolean);
    if (faTokens.length > 0 && faTokens.every((t) => vocab.has(t))) {
      return {
        original: trimmed,
        corrected: faSwapped,
        reason: "layout",
        reasonLabel: "اصلاح خودکار زبان کیبورد (انگلیسی به فارسی)",
        confidence: 0.95,
        autoApplied: originalHitCount === 0,
        suggestions: [faSwapped, "لنت ترمز", "هوندا کلیک"],
      };
    }
  }

  if (hasPersian && !norm.split(" ").every((t) => vocab.has(t))) {
    const enSwapped = swapFaToEnLayout(trimmed);
    const translit = transliterateFinglishTokens(enSwapped);
    if (translit) {
      return {
        original: trimmed,
        corrected: translit,
        reason: "layout",
        reasonLabel: "اصلاح خودکار زبان کیبورد",
        confidence: 0.92,
        autoApplied: originalHitCount === 0,
        suggestions: [translit, enSwapped, "هوندا کلیک"],
      };
    }
  }

  // 3. Token-level Persian homophone & Damerau-Levenshtein typo fix
  const tokens = norm.split(" ").filter(Boolean);
  if (tokens.length === 0) return null;

  let anyChanged = false;
  const altSuggestions: string[] = [];
  const correctedTokens = tokens.map((tok) => {
    if (tok === "کلاج") {
      anyChanged = true;
      return "کلاچ";
    }
    const len = Array.from(tok).length;
    if ((vocab.get(tok) ?? 0) >= 10 || len <= 2) {
      return tok;
    }

    const maxDist = len <= 5 ? 1.25 : 2.1;
    let bestWord: string | null = null;
    let bestScore = Infinity;

    for (const [cand, weight] of vocab.entries()) {
      if (cand === tok) continue;
      const candLen = Array.from(cand).length;
      if (Math.abs(candLen - len) > 2) continue;
      const dist = persianDamerauLevenshtein(tok, cand);
      if (dist <= maxDist) {
        const score = dist - weight * 0.0015;
        if (score < bestScore) {
          bestScore = score;
          bestWord = cand;
        }
        if (dist <= 1.0 && altSuggestions.length < 3 && !altSuggestions.includes(cand)) {
          altSuggestions.push(cand);
        }
      }
    }

    if (bestWord) {
      anyChanged = true;
      return bestWord;
    }
    return tok;
  });

  if (!anyChanged) return null;

  const corrected = correctedTokens.join(" ");
  const suggestions = [corrected, ...altSuggestions.filter((s) => s !== corrected)].slice(0, 3);

  return {
    original: trimmed,
    corrected,
    reason: "typo",
    reasonLabel: "تصحیح هوشمند املایی",
    confidence: 0.91,
    autoApplied: originalHitCount === 0,
    suggestions,
  };
}
