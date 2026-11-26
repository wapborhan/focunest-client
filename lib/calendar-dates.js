import { TZ } from "./dates";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export const toBnDigits = (v) => String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const BN_MONTHS = [
  { en: "Boishakh", bn: "বৈশাখ", days: 31 },
  { en: "Joishtho", bn: "জ্যৈষ্ঠ", days: 31 },
  { en: "Asharh", bn: "আষাঢ়", days: 31 },
  { en: "Srabon", bn: "শ্রাবণ", days: 31 },
  { en: "Bhadro", bn: "ভাদ্র", days: 31 },
  { en: "Ashwin", bn: "আশ্বিন", days: 31 },
  { en: "Kartik", bn: "কার্তিক", days: 30 },
  { en: "Agrahayan", bn: "অগ্রহায়ণ", days: 30 },
  { en: "Poush", bn: "পৌষ", days: 30 },
  { en: "Magh", bn: "মাঘ", days: 30 },
  { en: "Falgun", bn: "ফাল্গুন", days: 29 },
  { en: "Chaitra", bn: "চৈত্র", days: 30 },
];

const HIJRI_BN_MONTHS = {
  Muharram: "মহররম",
  Safar: "সফর",
  "Rabiʻ I": "রবিউল আউয়াল",
  "Rabi' al-awwal": "রবিউল আউয়াল",
  "Rabiʻ II": "রবিউস সানি",
  "Rabi' al-thani": "রবিউস সানি",
  "Jumada I": "জমাদিউল আউয়াল",
  "Jumada al-awwal": "জমাদিউল আউয়াল",
  "Jumada II": "জমাদিউস সানি",
  "Jumada al-thani": "জমাদিউস সানি",
  Rajab: "রজব",
  "Shaʻban": "শাবান",
  "Sha'ban": "শাবান",
  Ramadan: "রমজান",
  Shawwal: "শাওয়াল",
  "Dhuʻl-Qiʻdah": "জিলকদ",
  "Dhu al-Qi'dah": "জিলকদ",
  "Dhuʻl-Hijjah": "জিলহজ",
  "Dhu al-Hijjah": "জিলহজ",
};

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/**
 * Converts a YYYY-MM-DD Gregorian date to the Bangladesh Bangla Academy calendar.
 */
export function getBanglaDate(ymd, lang = "en") {
  const [y, m, d] = ymd.split("-").map(Number);
  const currentUtc = Date.UTC(y, m - 1, d);
  const pohelaThisYear = Date.UTC(y, 3, 14); // April 14
  const startYear = currentUtc >= pohelaThisYear ? y : y - 1;
  const pohelaStart = Date.UTC(startYear, 3, 14);
  let diff = Math.round((currentUtc - pohelaStart) / 86400000);
  const bnYear = startYear - 593;

  const falgunLeap = isLeap(startYear + 1);
  let monthIdx = 0;
  for (let i = 0; i < BN_MONTHS.length; i++) {
    const len = i === 10 && falgunLeap ? 30 : BN_MONTHS[i].days;
    if (diff < len) {
      monthIdx = i;
      break;
    }
    diff -= len;
  }
  const bnDay = diff + 1;
  const mo = BN_MONTHS[monthIdx];
  return lang === "bn"
    ? `${toBnDigits(bnDay)} ${mo.bn} ${toBnDigits(bnYear)}`
    : `${bnDay} ${mo.en} ${bnYear}`;
}

export function getGregorianDate(date = new Date(), lang = "en") {
  if (lang === "bn") {
    return new Intl.DateTimeFormat("bn-BD", {
      timeZone: TZ,
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getHijriDate(date = new Date(), lang = "en") {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      timeZone: TZ,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(date);
    const day = parts.find((p) => p.type === "day")?.value ?? "";
    const month = parts.find((p) => p.type === "month")?.value ?? "";
    const year = parts.find((p) => p.type === "year")?.value ?? "";
    if (lang === "bn") {
      const bnMonth = HIJRI_BN_MONTHS[month] ?? month;
      return `${toBnDigits(day)} ${bnMonth} ${toBnDigits(year)} হি.`;
    }
    return `${day} ${month} ${year} AH`;
  } catch {
    return "";
  }
}
