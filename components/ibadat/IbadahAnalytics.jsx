"use client";
import { Award, Flame, MoonStar, Sparkles, UtensilsCrossed, HeartHandshake } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import StatCard from "@/components/ui/StatCard";
import { useTheme } from "@/components/layout/ThemeProvider";
import { chartColors } from "@/lib/chart-colors";
import { LABELS } from "@/lib/ibadat/constants";

export default function IbadahAnalytics({ summary, analytics, lang, onSelectDate }) {
  const t = LABELS[lang];
  const { resolved } = useTheme();
  const C = chartColors(resolved === "dark");

  const weeklyData = (analytics?.weekly?.days ?? []).map((d) => ({
    name: d.label,
    Score: d.score,
    Farz: d.farz,
  }));

  const monthlyData = (analytics?.monthly?.days ?? []).map((d) => ({
    name: String(d.dayNum),
    Score: d.score,
  }));

  const monthDays = analytics?.monthly?.days ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-ink">{t.analytics.title}</h2>
        <p className="text-sm text-muted">{t.analytics.subtitle}</p>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          i={0}
          icon={Award}
          title={t.analytics.todayScore}
          value={`${summary.score}%`}
          tone="text-primary"
        />
        <StatCard
          i={1}
          icon={Flame}
          title={t.common.streak}
          value={`${analytics?.streaks?.current ?? 0} ${t.common.days}`}
          tone="text-amber-600 dark:text-amber-400"
          note={`${t.common.longestStreak}: ${analytics?.streaks?.longest ?? 0}`}
        />
        <StatCard
          i={2}
          icon={MoonStar}
          title={t.analytics.salahConsistency}
          value={`${analytics?.monthly?.salahConsistencyPct ?? 0}%`}
          tone="text-primary"
          note={`${analytics?.monthly?.farzCompleted ?? 0} ${t.salah.farz}`}
        />
        <StatCard
          i={3}
          icon={UtensilsCrossed}
          title={t.analytics.fastingSummary}
          value={analytics?.monthly?.sawm?.totalCompleted ?? 0}
          note={`${t.sawm.allTimeCompleted ?? t.sawm.totalCompleted}: ${analytics?.monthly?.sawm?.allTimeCompleted ?? 0}`}
        />
        <StatCard
          i={4}
          icon={Sparkles}
          title={t.analytics.dhikrTotals}
          value={analytics?.monthly?.dhikrTotal ?? 0}
          tone="text-primary"
          note={`${t.common.weekly}: ${analytics?.weekly?.dhikrTotal ?? 0}`}
        />
        <StatCard
          i={5}
          icon={HeartHandshake}
          title={t.analytics.amalRate}
          value={`${analytics?.monthly?.amalCompletionPct ?? 0}%`}
          note={`${analytics?.monthly?.amalTotal ?? 0} ${t.common.completed}`}
        />
      </div>

      {/* Weekly & Monthly Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="mb-3 font-semibold text-ink">{t.analytics.weeklyChart}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ left: -16, right: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={C.grid} />
                <XAxis dataKey="name" fontSize={12} tick={{ fill: C.axis }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} fontSize={12} tick={{ fill: C.axis }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={C.tip} formatter={(v) => [`${v}%`, t.analytics.todayScore]} />
                <Bar dataKey="Score" fill={C.income} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card p-5">
          <h3 className="mb-3 font-semibold text-ink">{t.analytics.monthlyChart}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={C.grid} />
                <XAxis dataKey="name" fontSize={11} tick={{ fill: C.axis }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} fontSize={12} tick={{ fill: C.axis }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={C.tip} formatter={(v) => [`${v}%`, t.analytics.todayScore]} />
                <Area
                  type="monotone"
                  dataKey="Score"
                  stroke={C.income}
                  fill={C.income}
                  fillOpacity={0.2}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Monthly Ibadah Heatmap */}
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-ink">{t.analytics.heatmap}</h3>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span>0%</span>
            <span className="h-3 w-3 rounded bg-surface-3" />
            <span className="h-3 w-3 rounded bg-emerald-500/25" />
            <span className="h-3 w-3 rounded bg-emerald-500/60" />
            <span className="h-3 w-3 rounded bg-emerald-600" />
            <span>100%</span>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 sm:grid-cols-10 md:grid-cols-11">
          {monthDays.map((d) => {
            const bg =
              d.score >= 80
                ? "bg-emerald-600 text-white"
                : d.score >= 50
                  ? "bg-emerald-500/60 text-white"
                  : d.score > 0
                    ? "bg-emerald-500/25 text-ink"
                    : "bg-surface-2 text-muted";
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                title={`${d.date}: ${d.score}%`}
                className={`flex flex-col items-center justify-center rounded-xl py-2.5 text-xs transition hover:scale-105 ${bg}`}
              >
                <span className="font-semibold">{d.dayNum}</span>
                <span className="text-[10px] opacity-85">{d.score}%</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
