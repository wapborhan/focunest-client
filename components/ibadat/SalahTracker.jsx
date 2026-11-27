"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  Flame,
  AlertTriangle,
  Compass,
} from "lucide-react";
import {
  getPrayerLabel,
  LABELS,
  PRAYERS,
} from "@/lib/ibadat/constants";
import {
  getCurrentAndNextSalah,
} from "@/lib/ibadat/prayer-times";
import PrayerStreaks from "./PrayerStreaks";
import SalahCard from "./SalahCard";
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
  if (lang === "bn") {
    return h > 0 ? `${h} ঘণ্টা ${m} মিনিট` : `${m} মিনিট`;
  }
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function LiveSalahBanner({ date, lang, city = "dhaka", school = 1 }) {
  const t = LABELS[lang];
  const [nowMin, setNowMin] = useState(getDhakaNowMinutes);

  useEffect(() => {
    const id = setInterval(() => setNowMin(getDhakaNowMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const { times } = usePrayerTimes(date, city, school);
  const { current, next } = useMemo(
    () => getCurrentAndNextSalah(times, nowMin),
    [times, nowMin],
  );

  const prayerName = (key) => {
    const label = getPrayerLabel(key, date);
    return lang === "bn" ? `${label.bn} (${label.en})` : `${label.en} (${label.bn})`;
  };

  return (
    <section className="card relative overflow-hidden border-emerald-600/25 bg-gradient-to-r from-emerald-950 via-[#0c3a34] to-[#0b4f49] p-3.5 text-white sm:p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
            <Compass size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                {t.salah.currentSalah}
              </p>
              {current && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-amber-200">
                  {formatDuration(current.remainingMin, lang)}{" "}
                  {lang === "bn" ? "বাকি" : "left"}
                </span>
              )}
            </div>
            {current ? (
              <>
                <p className="mt-0.5 truncate text-base font-bold text-white">
                  {prayerName(current.key)}
                </p>
                <p className="text-[11px] tabular-nums text-emerald-100/80">
                  {current.startLabel} – {current.endLabel}
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-xs font-medium text-emerald-100/90">
                {t.salah.noCurrentSalah}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-emerald-200">
            <Clock size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                {t.salah.nextSalah}
              </p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-amber-200">
                {lang === "bn"
                  ? `${formatDuration(next.inMinutes, lang)} পর`
                  : `in ${formatDuration(next.inMinutes, lang)}`}
              </span>
            </div>
            <p className="mt-0.5 truncate text-base font-bold text-white">
              {prayerName(next.key)}
            </p>
            <p className="text-[11px] tabular-nums text-emerald-100/80">
              {t.salah.startsAt}: <strong className="text-white">{next.startLabel}</strong>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SalahTracker({
  day,
  summary,
  analytics,
  settings,
  lang,
  onUpdateSalah,
  onSelectDate,
  saving,
}) {
  const t = LABELS[lang];
  const salah = day.salah;

  const { times: prayerTimes } = usePrayerTimes(
    day.date,
    settings?.prayerCity ?? "dhaka",
    settings?.prayerSchool ?? 1
  );
  const farzPct = Math.round((summary.farzCompleted / 5) * 100);
  const sunnahPct = Math.round(
    (summary.sunnahCompleted / summary.sunnahTotal) * 100,
  );

  const monthDays = analytics?.monthly?.days ?? [];
  const missedHistory = analytics?.monthly?.missedPrayers ?? [];
  const salahStreaks = analytics?.salahStreaks ?? {};

  return (
    <div className="space-y-6">
      {/* Header & Progress Overview */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{t.salah.title}</h2>
            <p className="text-sm text-muted">{t.salah.subtitle}</p>
          </div>
          <span className="badge">
            {summary.farzCompleted}/5 {t.salah.farz}
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>{t.salah.farzProgress}</span>
              <span className="text-primary">{farzPct}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${farzPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>{t.salah.sunnahProgress}</span>
              <span className="text-amber-600 dark:text-amber-400">
                {sunnahPct}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{ width: `${sunnahPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>{t.salah.witrStatus}</span>
              <span
                className={salah.witr.completed ? "text-primary" : "text-muted"}
              >
                {salah.witr.completed
                  ? `${t.common.completed} (${salah.witr.rakats})`
                  : t.common.pending}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: salah.witr.completed ? "100%" : "0%" }}
              />
            </div>
          </div>
        </div>

        {/* Prayer-wise Streaks */}
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-ink">
            <Flame size={14} className="text-amber-500" aria-hidden />
            {t.salah.prayerStreaks}
          </p>
          <PrayerStreaks salahStreaks={salahStreaks} lang={lang} />
        </div>
      </div>

      {/* Five Daily Prayers */}
      <div className="grid gap-3 md:grid-cols-2">
        {PRAYERS.map((p) => (
          <SalahCard
            key={p.key}
            prayer={p}
            date={day.date}
            entry={salah[p.key]}
            witr={p.key === "isha" ? salah.witr : undefined}
            windowTime={prayerTimes[p.key]}
            lang={lang}
            onUpdateSalah={onUpdateSalah}
            saving={saving}
          />
        ))}
      </div>

      {/* Calendar & Missed History */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4 sm:p-5 ">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-ink">{t.salah.calendarTitle}</h3>
            <span className="text-xs text-muted">
              {t.salah.statsTitle}:{" "}
              {analytics?.monthly?.salahConsistencyPct ?? 0}% {t.salah.farz}
            </span>
          </div>
          <div className="grid grid-cols-7 place-items-center gap-2">
            {monthDays.map((d) => {
              const selected = d.date === day.date;
              const pct = Math.round((d.farzCompleted / 5) * 100);
              const r = 15;
              const c = 2 * Math.PI * r;
              const offset = c - (pct / 100) * c;
              const strokeClass =
                d.farzCompleted === 5
                  ? "stroke-emerald-500"
                  : d.farzCompleted >= 3
                    ? "stroke-teal-500"
                    : d.farzCompleted > 0
                      ? "stroke-amber-500"
                      : "stroke-transparent";

              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => onSelectDate(d.date)}
                  title={`${d.date}: ${d.farzCompleted}/5 (${pct}%)`}
                  className={`relative grid h-9 w-9 place-items-center rounded-full transition hover:bg-surface-2 ${
                    selected
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                      : ""
                  }`}
                >
                  <svg
                    className="-rotate-90"
                    width="36"
                    height="36"
                    viewBox="0 0 36 36"
                    aria-hidden
                  >
                    <circle
                      cx="18"
                      cy="18"
                      r={r}
                      fill="none"
                      strokeWidth="3"
                      className="stroke-surface-3"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r={r}
                      fill="none"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={offset}
                      className={`transition-all duration-500 ${strokeClass}`}
                    />
                  </svg>
                  <span className="absolute text-xs font-semibold tabular-nums text-ink">
                    {d.dayNum}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card p-4 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-ink">
            <AlertTriangle size={16} className="text-amber-500" aria-hidden />
            {t.salah.missedHistory}
          </h3>
          {missedHistory.length === 0 ? (
            <p className="rounded-xl bg-brand-soft/60 p-3 text-xs font-medium text-primary-strong">
              {t.salah.noMissed}
            </p>
          ) : (
            <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {missedHistory.map((m, idx) => (
                <li
                  key={`${m.date}-${m.prayer}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-ink">
                    {lang === "bn" ? m.bn : m.en}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectDate(m.date)}
                    className="text-primary hover:underline"
                  >
                    {m.date}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
