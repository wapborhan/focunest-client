"use client";
import { useState } from "react";
import { Plus, Trash2, Sparkles, Target, TrendingUp } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import { DEFAULT_DHIKRS, DHIKR_TARGET_PRESETS, LABELS } from "@/lib/ibadat/constants";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const fmtNum = (n, lang) =>
  lang === "bn" ? String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : String(n);

export default function DhikrTracker({
  day,
  summary,
  settings,
  analytics,
  lang,
  onUpdateDhikr,
  onUpdateSettings,
  saving,
}) {
  const t = LABELS[lang];
  const allDhikrs = [...DEFAULT_DHIKRS, ...(settings.customDhikrs ?? [])];
  const [selectedKey, setSelectedKey] = useState(allDhikrs[0].key);
  const [customTargetInput, setCustomTargetInput] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newBn, setNewBn] = useState("");
  const [newTarget, setNewTarget] = useState(33);
  const [goalInput, setGoalInput] = useState(String(settings.dhikrDailyGoal ?? 300));

  const activeDhikr = allDhikrs.find((d) => d.key === selectedKey) ?? allDhikrs[0];
  const savedItem = day.dhikr.items.find((i) => i.key === activeDhikr.key);
  const count = savedItem?.count ?? 0;
  const target =
    savedItem?.target ??
    settings.dhikrTargets?.[activeDhikr.key] ??
    activeDhikr.defaultTarget ??
    33;

  const pct = Math.min(100, Math.round((count / (target || 1)) * 100));
  const dailyGoalPct = Math.min(100, Math.round((summary.dhikrTotal / (settings.dhikrDailyGoal || 300)) * 100));

  const handleAddCustom = async (e) => {
    e.preventDefault();
    if (!newEn.trim()) return;
    await onUpdateSettings({
      addCustomDhikr: { en: newEn.trim(), bn: newBn.trim(), defaultTarget: Number(newTarget) || 33 },
    });
    setNewEn("");
    setNewBn("");
    setNewTarget(33);
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          i={0}
          icon={Sparkles}
          title={t.dhikr.dailyTotal}
          value={summary.dhikrTotal}
          tone="text-primary"
          note={`${t.dhikr.dailyGoal}: ${settings.dhikrDailyGoal} (${dailyGoalPct}%)`}
        />
        <StatCard
          i={1}
          icon={TrendingUp}
          title={t.dhikr.weeklyTotal}
          value={analytics?.weekly?.dhikrTotal ?? 0}
          note={t.common.weekly}
        />
        <StatCard
          i={2}
          icon={Target}
          title={t.dhikr.monthlyTotal}
          value={analytics?.monthly?.dhikrTotal ?? 0}
          tone="text-amber-600 dark:text-amber-400"
          note={t.common.monthly}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* Main Tasbih & Dhikr Selector */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Digital Tasbih Counter */}
        <section className="card flex flex-col items-center justify-between p-6 lg:col-span-3">
          <div className="w-full text-center">
            <h2 className="text-lg font-semibold text-ink">{lang === "bn" ? activeDhikr.bn : activeDhikr.en}</h2>
            {activeDhikr.arabic && (
              <p className="mt-1 text-2xl font-medium text-primary" dir="rtl">
                {activeDhikr.arabic}
              </p>
            )}
          </div>

          {/* Beaded Tasbih Tap Ring */}
          {(() => {
            const totalBeads = 33;
            const exactFilled = (Math.min(count, target) / (target || 1)) * totalBeads;
            const ringR = 142;
            const cx = 170;
            const cy = 170;
            const beadR = 7.5;
            const pieR = beadR / 2;
            const pieC = 2 * Math.PI * pieR;
            return (
              <div className="relative my-5 grid h-[264px] w-[264px] place-items-center md:h-[340px] md:w-[340px]">
                <svg
                  viewBox="0 0 340 340"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden
                >
                  {Array.from({ length: totalBeads }, (_, i) => {
                    const angle = (i / totalBeads) * 2 * Math.PI - Math.PI / 2;
                    const x = cx + ringR * Math.cos(angle);
                    const y = cy + ringR * Math.sin(angle);
                    const rawFill = Math.max(0, Math.min(1, exactFilled - i));
                    const fill = rawFill >= 0.98 ? 1 : rawFill;
                    return (
                      <g key={i}>
                        <circle
                          cx={x}
                          cy={y}
                          r={beadR}
                          strokeWidth={1.5}
                          className={
                            fill > 0
                              ? "fill-transparent stroke-emerald-500/70 transition-all duration-200 dark:stroke-emerald-400/70"
                              : "fill-transparent stroke-line-strong transition-all duration-200"
                          }
                        />
                        {fill > 0 && (
                          <circle
                            cx={x}
                            cy={y}
                            r={pieR}
                            fill="none"
                            strokeWidth={beadR}
                            strokeDasharray={pieC}
                            strokeDashoffset={pieC * (1 - fill)}
                            transform={`rotate(-90 ${x} ${y})`}
                            className="stroke-emerald-600 transition-all duration-200 dark:stroke-emerald-400"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                <button
                  type="button"
                  disabled={saving}
                  aria-label={t.dhikr.tapToCount}
                  onClick={() => onUpdateDhikr({ key: activeDhikr.key, action: "increment", delta: 1 })}
                  className="group relative grid h-36 w-36 place-items-center rounded-full border border-emerald-600/20 bg-gradient-to-b from-white via-[#faf9f2] to-[#efede0] shadow-[0_10px_30px_rgba(15,118,110,0.12),inset_0_-6px_14px_rgba(0,0,0,0.04)] transition active:scale-95 md:h-48 md:w-48 dark:border-emerald-500/30 dark:from-surface-2 dark:via-surface dark:to-[#0c1a17] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                >
                  <div className="flex items-baseline justify-center gap-1 tabular-nums">
                    <span className="text-4xl font-bold tracking-tight text-emerald-700 md:text-5xl dark:text-emerald-400">
                      {fmtNum(count, lang)}
                    </span>
                    <span className="text-sm font-medium text-muted md:text-base">/ {fmtNum(target, lang)}</span>
                  </div>
                </button>
              </div>
            );
          })()}

          {count >= target && (
            <p className="mb-3 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {t.dhikr.completedRounds}
            </p>
          )}

          {/* Progress Bar */}
          <div className="w-full space-y-1.5">
            <div className="flex justify-between text-xs text-muted">
              <span>{t.common.progress}</span>
              <span className="font-semibold text-primary">{pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Target Presets */}
          <div className="mt-5 w-full border-t border-line pt-4">
            <p className="mb-2 text-xs font-medium text-muted">{t.dhikr.target}</p>
            <div className="flex flex-wrap items-center gap-2">
              {DHIKR_TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={saving}
                  onClick={() => onUpdateDhikr({ key: activeDhikr.key, action: "target", target: preset })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    target === preset
                      ? "bg-primary text-white"
                      : "border border-line bg-surface-2 text-ink hover:border-primary/40"
                  }`}
                >
                  {preset}
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = parseInt(customTargetInput, 10);
                  if (val > 0) {
                    onUpdateDhikr({ key: activeDhikr.key, action: "target", target: val });
                    setCustomTargetInput("");
                  }
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={customTargetInput}
                  onChange={(e) => setCustomTargetInput(e.target.value)}
                  placeholder={t.dhikr.customTarget}
                  className="w-28 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-xs text-ink focus:border-brand focus:outline-none"
                />
                <button type="submit" className="btn btn-ghost px-2.5 py-1 text-xs">
                  {t.common.save}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Dhikr List + Custom Dhikr + Daily Goal */}
        <div className="space-y-4 lg:col-span-2">
          <section className="card p-4">
            <h3 className="mb-3 font-semibold text-ink">{t.tabs.dhikr}</h3>
            <div className="space-y-1.5">
              {allDhikrs.map((d) => {
                const item = day.dhikr.items.find((i) => i.key === d.key);
                const c = item?.count ?? 0;
                const tgt = item?.target ?? settings.dhikrTargets?.[d.key] ?? d.defaultTarget ?? 33;
                const active = d.key === activeDhikr.key;
                return (
                  <div
                    key={d.key}
                    className={`flex items-center justify-between rounded-xl border p-2.5 transition ${
                      active ? "border-primary bg-brand-soft/60" : "border-line bg-surface-2 hover:border-line-strong"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedKey(d.key)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                    >
                      <span className="truncate text-sm font-medium text-ink">
                        {lang === "bn" ? d.bn : d.en}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-primary">
                        {c}/{tgt}
                      </span>
                    </button>
                    {d.custom && (
                      <button
                        type="button"
                        aria-label={t.common.delete}
                        onClick={() => {
                          if (selectedKey === d.key) setSelectedKey(DEFAULT_DHIKRS[0].key);
                          onUpdateSettings({ removeCustomDhikrKey: d.key });
                        }}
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

          {/* Daily Goal */}
          <section className="card p-4">
            <label className="lbl" htmlFor="dhikr-daily-goal">
              {t.dhikr.dailyGoal}
            </label>
            <div className="flex gap-2">
              <input
                id="dhikr-daily-goal"
                type="number"
                min={1}
                max={100000}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="field"
              />
              <button
                type="button"
                onClick={() => {
                  const g = parseInt(goalInput, 10);
                  if (g > 0) onUpdateSettings({ dhikrDailyGoal: g });
                }}
                className="btn btn-primary shrink-0"
              >
                {t.common.save}
              </button>
            </div>
          </section>

          {/* Add Custom Dhikr */}
          <section className="card p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">{t.dhikr.addCustom}</h3>
            <form onSubmit={handleAddCustom} className="space-y-2.5">
              <input
                type="text"
                required
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder={t.dhikr.dhikrNameEn}
                className="field"
              />
              <input
                type="text"
                value={newBn}
                onChange={(e) => setNewBn(e.target.value)}
                placeholder={t.dhikr.dhikrNameBn}
                className="field"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="field w-28"
                />
                <button type="submit" className="btn btn-primary flex-1">
                  <Plus size={15} aria-hidden />
                  {t.common.add}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
