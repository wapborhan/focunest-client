"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Flame,
  MoonStar,
  Sparkles,
  AlertTriangle,
  Compass,
} from "lucide-react";
import {
  FARZ_STATUSES,
  LABELS,
  PRAYERS,
  SUNNAH_STATUSES,
} from "@/lib/ibadat/constants";
import {
  BD_CITIES,
  getCurrentAndNextSalah,
} from "@/lib/ibadat/prayer-times";
import PrayerStreaks from "./PrayerStreaks";
import { usePrayerTimes } from "./usePrayerTimes";

const WITR_RAKATS = [1, 3, 5, 7, 9, 11];
const FARZ_DONE = new Set(["jamaat", "awwal", "late", "completed"]);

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

export function LiveSalahBanner({ date, lang, city = "dhaka", school = 1, onChangeLocation }) {
  const t = LABELS[lang];
  const [nowMin, setNowMin] = useState(getDhakaNowMinutes);

  useEffect(() => {
    const id = setInterval(() => setNowMin(getDhakaNowMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  const { times, source } = usePrayerTimes(date, city, school);
  const { current, next } = useMemo(
    () => getCurrentAndNextSalah(times, nowMin),
    [times, nowMin],
  );

  const prayerName = (key) => {
    const p = PRAYERS.find((x) => x.key === key);
    return p
      ? lang === "bn"
        ? `${p.bn} (${p.en})`
        : `${p.en} (${p.bn})`
      : key;
  };

  return (
    <section className="card overflow-hidden border-emerald-600/25 bg-gradient-to-r from-emerald-950 via-[#0c3a34] to-[#0b4f49] p-4 text-white sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-300">
            <Compass size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80">
              {t.salah.currentSalah}
            </p>
            {current ? (
              <>
                <p className="mt-0.5 text-lg font-bold text-white">
                  {prayerName(current.key)}
                </p>
                <p className="text-xs text-emerald-100/85">
                  {current.startLabel} – {current.endLabel} ·{" "}
                  <span className="font-semibold text-amber-200">
                    {formatDuration(current.remainingMin, lang)}{" "}
                    {lang === "bn" ? "বাকি" : "left"}
                  </span>
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-medium text-emerald-100/90">
                {t.salah.noCurrentSalah}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 border-t border-white/10 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
            <Clock size={20} aria-hidden />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80">
              {t.salah.nextSalah}
            </p>
            <p className="mt-0.5 text-lg font-bold text-white">
              {prayerName(next.key)}
            </p>
            <p className="text-xs text-emerald-100/85">
              {t.salah.startsAt}:{" "}
              <strong className="text-white">{next.startLabel}</strong> ·{" "}
              <span className="font-semibold text-amber-200">
                {lang === "bn"
                  ? `${formatDuration(next.inMinutes, lang)} পর`
                  : `in ${formatDuration(next.inMinutes, lang)}`}
              </span>
            </p>
          </div>
        </div>
      </div>

      {onChangeLocation && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="City"
              value={city}
              onChange={(e) => onChangeLocation({ prayerCity: e.target.value })}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white focus:outline-none [&>option]:text-ink"
            >
              {BD_CITIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {lang === "bn" ? c.bn : c.en}
                </option>
              ))}
            </select>
            <select
              aria-label="Asr method"
              value={school}
              onChange={(e) => onChangeLocation({ prayerSchool: Number(e.target.value) })}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white focus:outline-none [&>option]:text-ink"
            >
              <option value={1}>{lang === "bn" ? "হানাফি" : "Hanafi"}</option>
              <option value={0}>{lang === "bn" ? "শাফিঈ" : "Standard"}</option>
            </select>
          </div>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase text-emerald-100">
            {source === "aladhan" ? "AlAdhan API" : "Local"}
          </span>
        </div>
      )}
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

  const farzBtnClass = (key, active) => {
    if (!active) {
      return "border border-line bg-surface-2 text-ink/80 hover:border-primary/40 hover:text-ink";
    }
    if (key === "jamaat") return "bg-emerald-600 text-white shadow-sm";
    if (key === "awwal") return "bg-teal-600 text-white shadow-sm";
    if (key === "late") return "bg-amber-600 text-white shadow-sm";
    if (key === "missed") return "bg-red-600 text-white shadow-sm";
    return "bg-surface-3 font-semibold text-ink ring-1 ring-line-strong";
  };

  const sunnahBtnClass = (key, active) => {
    if (!active) {
      return "border border-line bg-surface text-muted hover:text-ink";
    }
    if (key === "completed") return "bg-emerald-600 text-white shadow-sm";
    if (key === "missed") return "bg-red-600 text-white shadow-sm";
    return "bg-surface-3 font-semibold text-ink ring-1 ring-line-strong";
  };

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
      <div className="grid gap-4 md:grid-cols-2">
        {PRAYERS.map((p) => {
          const entry = salah[p.key];
          const normalizedFarz =
            entry.farz === "completed" ? "awwal" : entry.farz;
          const isDone = FARZ_DONE.has(entry.farz);
          const isMissed = entry.farz === "missed";
          const windowTime = prayerTimes[p.key];

          return (
            <section
              key={p.key}
              className={`card p-4 transition-all ${
                isDone
                  ? "border-emerald-500/40 bg-emerald-500/[0.03]"
                  : isMissed
                    ? "border-red-500/30"
                    : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-xl ${
                      isDone
                        ? "bg-primary text-white"
                        : isMissed
                          ? "bg-danger-soft text-danger"
                          : "bg-brand-soft text-primary"
                    }`}
                  >
                    <MoonStar size={17} aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold text-ink">
                      {lang === "bn" ? p.bn : p.en}
                    </h3>
                    <p className="text-xs text-muted">
                      {lang === "bn" ? p.en : p.bn}
                    </p>
                  </div>
                </div>

                {/* Prayer Time Window */}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-primary">
                  <Clock size={12} aria-hidden />
                  {windowTime?.label}
                </span>
              </div>

              {/* Farz Status Buttons */}
              <div className="mt-3.5">
                <p className="mb-1.5 text-xs font-medium text-muted">
                  {t.salah.farz}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FARZ_STATUSES.map((st) => {
                    const active = normalizedFarz === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          onUpdateSalah({ prayer: p.key, farz: st.key })
                        }
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${farzBtnClass(st.key, active)}`}
                      >
                        {lang === "bn" ? st.bn : st.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Completion Time */}
              <div className="mt-3 flex items-center gap-2">
                <Clock size={14} className="shrink-0 text-muted" aria-hidden />
                <label className="text-xs text-muted" htmlFor={`time-${p.key}`}>
                  {t.salah.time}:
                </label>
                <input
                  id={`time-${p.key}`}
                  type="time"
                  value={entry.farzTime || ""}
                  disabled={saving}
                  onChange={(e) =>
                    onUpdateSalah({ prayer: p.key, farzTime: e.target.value })
                  }
                  className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>

              {/* Sunnah Categories as Buttons */}
              <div className="mt-3 border-t border-line pt-3">
                <p className="mb-2 text-xs font-medium text-muted">
                  {t.salah.sunnah}
                </p>
                <div className="space-y-2">
                  {p.sunnah.map((sn) => {
                    const currentSunnah = entry.sunnah?.[sn.key] || "none";
                    return (
                      <div
                        key={sn.key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2"
                      >
                        <span className="text-xs font-medium text-ink">
                          {lang === "bn" ? sn.bn : sn.en}
                        </span>
                        <div className="flex items-center gap-1">
                          {SUNNAH_STATUSES.map((st) => {
                            const active = currentSunnah === st.key;
                            return (
                              <button
                                key={st.key}
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  onUpdateSalah({
                                    prayer: p.key,
                                    sunnahKey: sn.key,
                                    sunnahValue: st.key,
                                  })
                                }
                                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${sunnahBtnClass(
                                  st.key,
                                  active,
                                )}`}
                              >
                                {lang === "bn" ? st.bn : st.en}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Witr Tracker under Isha */}
              {p.key === "isha" && (
                <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles
                        size={15}
                        className="text-amber-600 dark:text-amber-400"
                        aria-hidden
                      />
                      <span className="text-xs font-semibold text-ink">
                        {t.salah.witr}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        onUpdateSalah({
                          witr: {
                            completed: !salah.witr.completed,
                            rakats: salah.witr.rakats,
                          },
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        salah.witr.completed
                          ? "bg-amber-600 text-white"
                          : "border border-line bg-surface text-ink hover:border-amber-500/40"
                      }`}
                    >
                      <Check size={13} aria-hidden />
                      {salah.witr.completed
                        ? t.common.completed
                        : t.common.pending}
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-xs text-muted">
                      {t.salah.rakats}:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {WITR_RAKATS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            onUpdateSalah({
                              witr: {
                                completed: salah.witr.completed,
                                rakats: r,
                              },
                            })
                          }
                          className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${
                            salah.witr.rakats === r
                              ? "bg-amber-600 text-white"
                              : "bg-surface text-muted hover:text-ink"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          );
        })}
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
