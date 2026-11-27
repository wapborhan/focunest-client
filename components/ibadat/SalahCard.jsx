"use client";
import { Check, Clock, MoonStar, Sparkles, X } from "lucide-react";
import {
  FARZ_STATUSES,
  getPrayerLabel,
  getPrayerSunnahs,
  isFridayDate,
  LABELS,
  SUNNAH_STATUSES,
} from "@/lib/ibadat/constants";

const WITR_RAKATS = [1, 3, 5, 7, 9, 11];
const FARZ_DONE = new Set(["jamaat", "awwal", "late", "completed"]);

const farzBtnClass = (key, active) => {
  if (!active) return "text-muted hover:bg-surface/80 hover:text-ink";
  if (key === "jamaat") return "bg-emerald-600 text-white shadow-sm";
  if (key === "awwal") return "bg-teal-600 text-white shadow-sm";
  if (key === "late") return "bg-amber-600 text-white shadow-sm";
  if (key === "missed") return "bg-red-600 text-white shadow-sm";
  return "bg-surface font-semibold text-ink shadow-sm ring-1 ring-line";
};

const sunnahBtnClass = (key, active) => {
  if (!active) return "text-muted hover:text-ink";
  if (key === "completed") return "bg-emerald-600 text-white shadow-sm";
  if (key === "missed") return "bg-red-600 text-white shadow-sm";
  return "bg-surface font-semibold text-ink shadow-sm ring-1 ring-line";
};

export default function SalahCard({
  prayer: p,
  date,
  entry,
  witr,
  windowTime,
  lang,
  onUpdateSalah,
  saving,
}) {
  const t = LABELS[lang];
  const label = getPrayerLabel(p, date);
  const prayerSunnahs = getPrayerSunnahs(p, date);
  const isJumuah = p.key === "dhuhr" && isFridayDate(date);
  const normalizedFarz = entry.farz === "completed" ? "awwal" : entry.farz;
  const isDone = FARZ_DONE.has(entry.farz);
  const isMissed = entry.farz === "missed";

  return (
    <section
      className={`card relative overflow-hidden border-l-4 p-3.5 transition-all ${
        isDone
          ? "border-emerald-500/40 border-l-emerald-500 bg-emerald-500/[0.025]"
          : isMissed
            ? "border-red-500/30 border-l-red-500 bg-red-500/[0.02]"
            : "border-l-primary/35"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors ${
              isDone
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                : isMissed
                  ? "bg-danger-soft text-danger"
                  : "bg-brand-soft text-primary"
            }`}
          >
            {isDone ? (
              <Check size={15} strokeWidth={2.5} aria-hidden />
            ) : isMissed ? (
              <X size={15} strokeWidth={2.5} aria-hidden />
            ) : (
              <MoonStar size={15} aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <h3 className="truncate text-sm font-bold text-ink">
                {lang === "bn" ? label.bn : label.en}
              </h3>
              <span className="truncate text-[11px] font-medium text-muted">
                {lang === "bn" ? label.en : label.bn}
              </span>
            </div>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-primary">
          <Clock size={11} aria-hidden />
          {windowTime?.label}
        </span>
      </div>

      {/* Farz */}
      <div className="mt-3 space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
          <span>{t.salah.farz}</span>
          {isJumuah && (
            <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-primary">
              {lang === "bn" ? "২ রাকাত" : "2 Rakats"}
            </span>
          )}
        </p>

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1 sm:grid-cols-5">
          {FARZ_STATUSES.map((st) => {
            const active = normalizedFarz === st.key;
            return (
              <button
                key={st.key}
                type="button"
                disabled={saving}
                onClick={() => onUpdateSalah({ prayer: p.key, farz: st.key })}
                className={`truncate rounded-lg px-1.5 py-1 text-center text-[11px] font-medium transition ${farzBtnClass(st.key, active)}`}
              >
                {lang === "bn" ? st.bn : st.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sunnah */}
      <div className="mt-2.5 space-y-1.5 border-t border-line/70 pt-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
          {t.salah.sunnah}
        </p>
        {prayerSunnahs.map((sn) => {
          const currentSunnah = entry.sunnah?.[sn.key] || "none";
          return (
            <div
              key={sn.key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-surface-2/60 px-2.5 py-1.5"
            >
              <span className="text-[11px] font-medium text-ink">
                {lang === "bn" ? sn.bn : sn.en}
              </span>
              <div className="flex items-center gap-0.5 rounded-lg bg-surface-3/70 p-0.5">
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
                      className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${sunnahBtnClass(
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

      {/* Witr under Isha */}
      {p.key === "isha" && witr && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <Sparkles
              size={13}
              className="text-amber-600 dark:text-amber-400"
              aria-hidden
            />
            <span className="text-[11px] font-semibold text-ink">
              {t.salah.witr}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex gap-0.5 rounded-lg bg-surface/70 p-0.5">
              {WITR_RAKATS.map((rk) => (
                <button
                  key={rk}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    onUpdateSalah({
                      witr: { completed: witr.completed, rakats: rk },
                    })
                  }
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums transition ${
                    witr.rakats === rk
                      ? "bg-amber-600 text-white shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {rk}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                onUpdateSalah({
                  witr: { completed: !witr.completed, rakats: witr.rakats },
                })
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                witr.completed
                  ? "bg-amber-600 text-white shadow-sm"
                  : "border border-line bg-surface text-ink hover:border-amber-500/40"
              }`}
            >
              <Check size={11} aria-hidden />
              {witr.completed ? t.common.completed : t.common.pending}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
