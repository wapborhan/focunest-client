/**
 * Lightweight solar prayer-time calculator + AlAdhan API helpers.
 * Defaults to Dhaka (23.8103° N, 90.4125° E, UTC+6, Fajr 18°, Isha 18°, Hanafi Asr).
 */
export const BD_CITIES = [
  { key: "dhaka", en: "Dhaka", bn: "ঢাকা", lat: 23.8103, lng: 90.4125 },
  { key: "chattogram", en: "Chattogram", bn: "চট্টগ্রাম", lat: 22.3569, lng: 91.7832 },
  { key: "sylhet", en: "Sylhet", bn: "সিলেট", lat: 24.8949, lng: 91.8687 },
  { key: "rajshahi", en: "Rajshahi", bn: "রাজশাহী", lat: 24.3745, lng: 88.6042 },
  { key: "khulna", en: "Khulna", bn: "খুলনা", lat: 22.8456, lng: 89.5403 },
  { key: "barishal", en: "Barishal", bn: "বরিশাল", lat: 22.701, lng: 90.3535 },
  { key: "rangpur", en: "Rangpur", bn: "রংপুর", lat: 25.7439, lng: 89.2752 },
  { key: "mymensingh", en: "Mymensingh", bn: "ময়মনসিংহ", lat: 24.7471, lng: 90.4203 },
  { key: "cumilla", en: "Cumilla", bn: "কুমিল্লা", lat: 23.4607, lng: 91.1809 },
];

export const getCity = (key) => BD_CITIES.find((c) => c.key === key) ?? BD_CITIES[0];

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const fixAngle = (a) => a - 360 * Math.floor(a / 360);
const fixHour = (h) => h - 24 * Math.floor(h / 24);

function julianDate(year, month, day) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * RAD) + 0.02 * Math.sin(2 * g * RAD));
  const e = 23.439 - 0.00000036 * D;
  const RA = Math.atan2(Math.cos(e * RAD) * Math.sin(L * RAD), Math.cos(L * RAD)) * DEG / 15;
  const decl = Math.asin(Math.sin(e * RAD) * Math.sin(L * RAD)) * DEG;
  const eqt = q / 15 - fixHour(RA);
  return { decl, eqt };
}

function hourAngleTime(angle, decl, lat, ccw) {
  const num = -Math.sin(angle * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD);
  const den = Math.cos(lat * RAD) * Math.cos(decl * RAD);
  const cosH = Math.max(-1, Math.min(1, num / den));
  const h = (Math.acos(cosH) * DEG) / 15;
  return ccw ? -h : h;
}

function toMinutes(hours) {
  return Math.round(fixHour(hours) * 60);
}

export function formatMinutes12h(totalMin) {
  const m = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(min).padStart(2, "0")} ${period}`;
}

export function buildPrayerWindows({ fajr, sunrise, dhuhr, asr, maghrib, isha }) {
  return {
    fajr: { start: fajr, end: sunrise, label: `${formatMinutes12h(fajr)} – ${formatMinutes12h(sunrise)}`, startLabel: formatMinutes12h(fajr) },
    dhuhr: { start: dhuhr, end: asr, label: `${formatMinutes12h(dhuhr)} – ${formatMinutes12h(asr)}`, startLabel: formatMinutes12h(dhuhr) },
    asr: { start: asr, end: maghrib, label: `${formatMinutes12h(asr)} – ${formatMinutes12h(maghrib)}`, startLabel: formatMinutes12h(asr) },
    maghrib: { start: maghrib, end: isha, label: `${formatMinutes12h(maghrib)} – ${formatMinutes12h(isha)}`, startLabel: formatMinutes12h(maghrib) },
    isha: { start: isha, end: fajr + 1440, label: `${formatMinutes12h(isha)} – ${formatMinutes12h(fajr)}`, startLabel: formatMinutes12h(isha) },
  };
}

export function parseTimeToMinutes(str) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(str || "").trim());
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function aladhanTimingsToWindows(timings) {
  return buildPrayerWindows({
    fajr: parseTimeToMinutes(timings.Fajr),
    sunrise: parseTimeToMinutes(timings.Sunrise),
    dhuhr: parseTimeToMinutes(timings.Dhuhr),
    asr: parseTimeToMinutes(timings.Asr),
    maghrib: parseTimeToMinutes(timings.Maghrib),
    isha: parseTimeToMinutes(timings.Isha),
  });
}

export function computePrayerTimes(ymd, { lat = 23.8103, lng = 90.4125, tz = 6, school = 1 } = {}) {
  const [y, m, d] = ymd.split("-").map(Number);
  const jd = julianDate(y, m, d) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd);
  const noon = 12 + tz - lng / 15 - eqt;

  const fajrH = noon + hourAngleTime(18, decl, lat, true);
  const sunriseH = noon + hourAngleTime(0.833, decl, lat, true);
  const dhuhrH = noon + 2 / 60;
  const shadow = school === 0 ? 1 : 2;
  const asrAngle = -Math.atan(1 / (shadow + Math.tan(Math.abs(lat - decl) * RAD))) * DEG;
  const asrH = noon + hourAngleTime(asrAngle, decl, lat, false);
  const maghribH = noon + hourAngleTime(0.833, decl, lat, false);
  const ishaH = noon + hourAngleTime(18, decl, lat, false);

  return buildPrayerWindows({
    fajr: toMinutes(fajrH),
    sunrise: toMinutes(sunriseH),
    dhuhr: toMinutes(dhuhrH),
    asr: toMinutes(asrH),
    maghrib: toMinutes(maghribH),
    isha: toMinutes(ishaH),
  });
}

export function getCurrentAndNextSalah(times, nowMinutes) {
  const order = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  let current = null;

  for (const key of order) {
    const t = times[key];
    if (key === "isha") {
      if (nowMinutes >= t.start || nowMinutes < times.fajr.start) {
        current = {
          key,
          startLabel: t.startLabel,
          endLabel: formatMinutes12h(times.fajr.start),
          remainingMin: nowMinutes >= t.start ? times.fajr.start + 1440 - nowMinutes : times.fajr.start - nowMinutes,
        };
      }
    } else if (nowMinutes >= t.start && nowMinutes < t.end) {
      current = {
        key,
        startLabel: t.startLabel,
        endLabel: formatMinutes12h(t.end),
        remainingMin: t.end - nowMinutes,
      };
    }
  }

  let next = null;
  for (const key of order) {
    if (times[key].start > nowMinutes) {
      next = {
        key,
        startLabel: times[key].startLabel,
        inMinutes: times[key].start - nowMinutes,
      };
      break;
    }
  }
  if (!next) {
    next = {
      key: "fajr",
      startLabel: times.fajr.startLabel,
      inMinutes: times.fajr.start + 1440 - nowMinutes,
    };
  }

  return { current, next };
}
