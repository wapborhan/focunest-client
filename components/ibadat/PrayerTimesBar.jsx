"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Compass, MapPin } from "lucide-react";
import { LABELS, PRAYERS } from "@/lib/ibadat/constants";
import { BD_CITIES, getCurrentAndNextSalah } from "@/lib/ibadat/prayer-times";
import { usePrayerTimes } from "./usePrayerTimes";

function getDhakaNowMinutes() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

function formatDuration(mins, lang) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === "bn") return h > 0 ? `${h} ঘণ্টা ${m} মিনিট` : `${m} মিনিট`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function PrayerTimesBar({
  date,
  lang = "en",
  city = "dhaka",
  school = 1,
  onChangeLocation,
}) {
  const t = LABELS[lang];
  const [nowMin, setNowMin] = useState(getDhakaNowMinutes);
  const [selCity, setSelCity] = useState(city);
  const [selSchool, setSelSchool] = useState(school);

  useEffect(() => {
    setSelCity(city);
  }, [city]);
  useEffect(() => {
    setSelSchool(school);
  }, [school]);

  useEffect(() => {
    const id = setInterval(() => setNowMin(getDhakaNowMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const { times, source } = usePrayerTimes(date, selCity, selSchool);
  const { current, next } = useMemo(() => getCurrentAndNextSalah(times, nowMin), [times, nowMin]);

  const prayerName = (key) => {
    const p = PRAYERS.find((x) => x.key === key);
    return p ? (lang === "bn" ? p.bn : p.en) : key;
  };

  return (
    <section className="card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          <Compass size={16} className="text-primary" aria-hidden />
          <span>{t.salah.prayerTime}</span>
          {current ? (
            <span className="badge bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              {t.salah.currentSalah}: {prayerName(current.key)} · {formatDuration(current.remainingMin, lang)}{" "}
              {lang === "bn" ? "বাকি" : "left"}
            </span>
          ) : (
            <span className="text-xs font-normal text-muted">{t.salah.noCurrentSalah}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="flex items-center gap-1">
            <Clock size={13} className="text-amber-500" aria-hidden />
            {t.salah.nextSalah}: <strong className="text-ink">{prayerName(next.key)}</strong> ({next.startLabel} ·{" "}
            {lang === "bn" ? `${formatDuration(next.inMinutes, lang)} পর` : `in ${formatDuration(next.inMinutes, lang)}`})
          </span>

          <div className="flex items-center gap-1.5">
            <MapPin size={13} className="text-primary" aria-hidden />
            <select
              aria-label="City"
              value={selCity}
              onChange={(e) => {
                const nextCity = e.target.value;
                setSelCity(nextCity);
                onChangeLocation?.({ prayerCity: nextCity });
              }}
              className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs font-medium text-ink focus:border-brand focus:outline-none"
            >
              {BD_CITIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {lang === "bn" ? c.bn : c.en}
                </option>
              ))}
            </select>

            <select
              aria-label="Asr method"
              value={selSchool}
              onChange={(e) => {
                const nextSchool = Number(e.target.value);
                setSelSchool(nextSchool);
                onChangeLocation?.({ prayerSchool: nextSchool });
              }}
              className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs font-medium text-ink focus:border-brand focus:outline-none"
            >
              <option value={1}>{lang === "bn" ? "হানাফি" : "Hanafi"}</option>
              <option value={0}>{lang === "bn" ? "শাফিঈ" : "Standard"}</option>
            </select>

            <span className="rounded-md bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted">
              {source === "aladhan" ? "AlAdhan" : "Local"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PRAYERS.map((p) => {
          const active = current?.key === p.key;
          const isNext = !current && next.key === p.key;
          const w = times[p.key];
          return (
            <Link
              key={p.key}
              href={`/ibadat/salah?date=${date}`}
              className={`rounded-xl border px-3 py-2.5 transition ${
                active
                  ? "border-emerald-500 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-900/15"
                  : isNext
                    ? "border-amber-500/40 bg-amber-500/[0.06] text-ink hover:border-amber-500/60"
                    : "border-line bg-surface-2 text-ink hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold">{lang === "bn" ? p.bn : p.en}</span>
                {active && (
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold">
                    {lang === "bn" ? "চলমান" : "Now"}
                  </span>
                )}
              </div>
              <p className={`mt-1 text-[11px] font-medium tabular-nums ${active ? "text-emerald-50" : "text-muted"}`}>
                {w.label}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
