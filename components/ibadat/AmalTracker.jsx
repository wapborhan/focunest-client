"use client";
import { useState } from "react";
import { CheckCircle2, HeartHandshake, Plus, Target, Trash2, TrendingUp } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import { DEFAULT_AMALS, LABELS } from "@/lib/ibadat/constants";

export default function AmalTracker({
  day,
  summary,
  settings,
  analytics,
  lang,
  onUpdateAmal,
  onUpdateSettings,
  saving,
}) {
  const t = LABELS[lang];
  const allAmals = [...DEFAULT_AMALS, ...(settings.customAmals ?? [])];
  const completedSet = new Set(day.amal.completedKeys);

  const [newEn, setNewEn] = useState("");
  const [newBn, setNewBn] = useState("");
  const [goalInput, setGoalInput] = useState(String(settings.amalDailyGoal ?? 6));

  const pct = Math.min(100, Math.round((summary.amalCount / (settings.amalDailyGoal || 6)) * 100));

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newEn.trim()) return;
    await onUpdateSettings({ addCustomAmal: { en: newEn.trim(), bn: newBn.trim() } });
    setNewEn("");
    setNewBn("");
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          i={0}
          icon={HeartHandshake}
          title={t.common.completed}
          value={`${summary.amalCount} / ${settings.amalDailyGoal}`}
          tone="text-primary"
          note={`${pct}% ${t.common.goal}`}
        />
        <StatCard
          i={1}
          icon={TrendingUp}
          title={t.amal.weeklyReport}
          value={analytics?.weekly?.amalTotal ?? 0}
          note={t.common.weekly}
        />
        <StatCard
          i={2}
          icon={Target}
          title={t.amal.monthlyAvg}
          value={`${analytics?.monthly?.amalCompletionPct ?? 0}%`}
          tone="text-amber-600 dark:text-amber-400"
          note={`${analytics?.monthly?.amalTotal ?? 0} ${t.common.monthly}`}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* Checklist + Custom Creator */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink">{t.amal.title}</h2>
              <p className="text-sm text-muted">{t.amal.subtitle}</p>
            </div>
            <span className="badge">{pct}%</span>
          </div>

          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {allAmals.map((a) => {
              const checked = completedSet.has(a.key);
              return (
                <div
                  key={a.key}
                  className={`flex items-center justify-between rounded-xl border p-3 transition ${
                    checked
                      ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                      : "border-line bg-surface-2 hover:border-line-strong"
                  }`}
                >
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => onUpdateAmal({ key: a.key, completed: !checked })}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <CheckCircle2
                      size={18}
                      className={`shrink-0 transition ${checked ? "text-primary" : "text-muted/40"}`}
                      aria-hidden
                    />
                    <span className={`truncate text-sm font-medium ${checked ? "text-ink" : "text-ink/80"}`}>
                      {lang === "bn" ? a.bn : a.en}
                    </span>
                  </button>
                  {a.custom && (
                    <button
                      type="button"
                      aria-label={t.common.delete}
                      onClick={() => onUpdateSettings({ removeCustomAmalKey: a.key })}
                      className="ml-2 rounded-lg p-1 text-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 size={14} aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <label className="lbl" htmlFor="amal-daily-goal">
              {t.amal.dailyGoal}
            </label>
            <div className="flex gap-2">
              <input
                id="amal-daily-goal"
                type="number"
                min={1}
                max={50}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="field"
              />
              <button
                type="button"
                onClick={() => {
                  const g = parseInt(goalInput, 10);
                  if (g > 0) onUpdateSettings({ amalDailyGoal: g });
                }}
                className="btn btn-primary shrink-0"
              >
                {t.common.save}
              </button>
            </div>
          </section>

          <section className="card p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">{t.amal.addCustom}</h3>
            <form onSubmit={handleAdd} className="space-y-2.5">
              <input
                type="text"
                required
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder={t.amal.amalNameEn}
                className="field"
              />
              <input
                type="text"
                value={newBn}
                onChange={(e) => setNewBn(e.target.value)}
                placeholder={t.amal.amalNameBn}
                className="field"
              />
              <button type="submit" className="btn btn-primary w-full">
                <Plus size={15} aria-hidden />
                {t.common.add}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
