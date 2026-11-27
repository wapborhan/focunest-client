"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Compass } from "lucide-react";
import { getPrayerLabel, LABELS, PRAYERS } from "@/lib/ibadat/constants";
import { getCurrentAndNextSalah } from "@/lib/ibadat/prayer-times";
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
}) {
  const t = LABELS[lang];
  const [nowMin, setNowMin] = useState(getDhakaNowMinutes);

  useEffect(() => {
    const id = setInterval(() => setNowMin(getDhakaNowMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const { times } = usePrayerTimes(date, city, school);
  const { current, next } = useMemo(() => getCurrentAndNextSalah(times, nowMin), [times, nowMin]);

  const prayerName = (key) => {
    const label = getPrayerLabel(key, date);
    return lang === "bn" ? label.bn : label.en;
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
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PRAYERS.map((p) => {
          const label = getPrayerLabel(p, date);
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
                <span className="text-xs font-semibold">{lang === "bn" ? label.bn : label.en}</span>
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
