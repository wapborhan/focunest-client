"use client";
import { useState, useEffect } from "react";
import { UtensilsCrossed, Sun, Moon, CheckCircle2, CalendarDays } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import { LABELS, VOLUNTARY_FAST_TAGS } from "@/lib/ibadat/constants";

const FAST_TYPES = ["none", "ramadan", "qaza", "voluntary"];
const FAST_STATUSES = ["completed", "missed", "excused"];

export default function SawmTracker({ day, analytics, lang, onUpdateSawm, onSelectDate, saving }) {
  const t = LABELS[lang];
  const [form, setForm] = useState(day.sawm);

  useEffect(() => {
    setForm(day.sawm);
  }, [day.sawm, day.date]);

  const dayOfWeek = new Date(`${day.date}T00:00:00Z`).getUTCDay();
  const isMonOrThu = dayOfWeek === 1 || dayOfWeek === 4;

  const commit = (patch) => {
    const next = { ...form, ...patch };
    if (next.type === "none") {
      next.status = "none";
    } else if (next.status === "none") {
      next.status = "completed";
    }
    setForm(next);
    onUpdateSawm(next);
  };

  const sawmStats = analytics?.monthly?.sawm ?? {
    totalCompleted: 0,
    ramadanCompleted: 0,
    qazaCompleted: 0,
    voluntaryCompleted: 0,
    allTimeCompleted: 0,
  };

  const monthDays = analytics?.monthly?.days ?? [];

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          i={0}
          icon={UtensilsCrossed}
          title={t.sawm.totalCompleted}
          value={sawmStats.allTimeCompleted}
          tone="text-primary"
          note={`${t.common.monthly}: ${sawmStats.totalCompleted}`}
        />
        <StatCard
          i={1}
          icon={Moon}
          title={t.sawm.ramadanDays}
          value={sawmStats.ramadanCompleted}
          note={t.common.monthly}
        />
        <StatCard
          i={2}
          icon={CalendarDays}
          title={t.sawm.qazaDays}
          value={sawmStats.qazaCompleted}
          tone="text-amber-600 dark:text-amber-400"
          note={t.common.monthly}
        />
        <StatCard
          i={3}
          icon={CheckCircle2}
          title={t.sawm.voluntaryDays}
          value={sawmStats.voluntaryCompleted}
          tone="text-primary"
          note={t.common.monthly}
        />
      </div>

      {/* Main Fasting Card */}
      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{t.sawm.title}</h2>
            <p className="text-sm text-muted">{t.sawm.subtitle}</p>
          </div>
          {isMonOrThu && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Sun size={14} aria-hidden />
              {t.sawm.monThuHint}
            </span>
          )}
        </div>

        {/* Category */}
        <div className="mt-5 space-y-2">
          <p className="lbl">{t.sawm.fastType}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FAST_TYPES.map((ft) => (
              <button
                key={ft}
                type="button"
                disabled={saving}
                onClick={() =>
                  commit({
                    type: ft,
                    voluntaryTag: ft === "voluntary" && isMonOrThu && !form.voluntaryTag ? "monday_thursday" : form.voluntaryTag,
                  })
                }
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  form.type === ft
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-line bg-surface-2 text-ink hover:border-primary/40"
                }`}
              >
                {t.sawm[ft]}
              </button>
            ))}
          </div>
        </div>

        {form.type !== "none" && (
          <div className="mt-5 space-y-5 border-t border-line pt-5">
            {/* Status */}
            <div className="space-y-2">
              <p className="lbl">{t.sawm.status}</p>
              <div className="flex flex-wrap gap-2">
                {FAST_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={saving}
                    onClick={() => commit({ status: st })}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                      form.status === st
                        ? st === "completed"
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : st === "missed"
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-amber-600 bg-amber-600 text-white"
                        : "border-line bg-surface-2 text-ink hover:bg-surface-3"
                    }`}
                  >
                    {t.common[st]}
                  </button>
                ))}
              </div>
            </div>

            {/* Sahri & Iftar */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface-2 p-3.5 transition hover:border-primary/40">
                <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Moon size={16} className="text-primary" aria-hidden />
                  {t.sawm.sahri}
                </span>
                <input
                  type="checkbox"
                  checked={form.sahri}
                  disabled={saving}
                  onChange={(e) => commit({ sahri: e.target.checked })}
                  className="h-4 w-4 accent-emerald-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface-2 p-3.5 transition hover:border-primary/40">
                <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Sun size={16} className="text-amber-500" aria-hidden />
                  {t.sawm.iftar}
                </span>
                <input
                  type="checkbox"
                  checked={form.iftar}
                  disabled={saving}
                  onChange={(e) => commit({ iftar: e.target.checked })}
                  className="h-4 w-4 accent-emerald-600"
                />
              </label>
            </div>

            {/* Voluntary Tag */}
            {form.type === "voluntary" && (
              <div className="space-y-2">
                <p className="lbl">{t.sawm.voluntaryTag}</p>
                <div className="flex flex-wrap gap-2">
                  {VOLUNTARY_FAST_TAGS.map((tag) => (
                    <button
                      key={tag.key}
                      type="button"
                      disabled={saving}
                      onClick={() => commit({ voluntaryTag: tag.key })}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        form.voluntaryTag === tag.key
                          ? "border-primary bg-brand-soft text-primary-strong"
                          : "border-line bg-surface-2 text-muted hover:text-ink"
                      }`}
                    >
                      {lang === "bn" ? tag.bn : tag.en}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Note */}
            <div>
              <label className="lbl" htmlFor="sawm-note">
                {t.common.notes}
              </label>
              <div className="flex gap-2">
                <input
                  id="sawm-note"
                  type="text"
                  value={form.note}
                  maxLength={200}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder={lang === "bn" ? "যেকোনো নোট লিখুন..." : "Add a reflection or note..."}
                  className="field"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onUpdateSawm(form)}
                  className="btn btn-primary shrink-0"
                >
                  {t.common.save}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Monthly Fasting Calendar */}
      <section className="card p-5">
        <h3 className="mb-3 font-semibold text-ink">{t.sawm.monthlyCalendar}</h3>
        <div className="grid grid-cols-7 gap-1.5">
          {monthDays.map((d) => {
            const selected = d.date === day.date;
            const tone =
              d.sawmStatus === "completed"
                ? "bg-emerald-600 text-white"
                : d.sawmStatus === "excused"
                  ? "bg-amber-500/25 text-ink"
                  : d.sawmStatus === "missed"
                    ? "bg-red-500/20 text-danger"
                    : "bg-surface-2 text-muted";
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                title={`${d.date}: ${d.sawmType} (${d.sawmStatus})`}
                className={`flex flex-col items-center justify-center rounded-xl py-2 text-xs transition ${tone} ${
                  selected ? "ring-2 ring-primary ring-offset-2 ring-offset-surface" : "hover:opacity-85"
                }`}
              >
                <span className="font-semibold">{d.dayNum}</span>
                <span className="text-[10px] capitalize opacity-80">
                  {d.sawmType !== "none" ? d.sawmType.slice(0, 3) : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
