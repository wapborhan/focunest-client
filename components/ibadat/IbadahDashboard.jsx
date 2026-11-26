"use client";
import { Flame, Award } from "lucide-react";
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
import { useTheme } from "@/components/layout/ThemeProvider";
import { chartColors } from "@/lib/chart-colors";
import { LABELS } from "@/lib/ibadat/constants";
import PrayerStreaks from "./PrayerStreaks";
import WorshipModulesGrid from "./WorshipModulesGrid";

function Ring({ pct }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center">
      <svg className="-rotate-90" width="112" height="112" viewBox="0 0 112 112" aria-hidden>
        <circle cx="56" cy="56" r={r} fill="none" strokeWidth="10" className="stroke-surface-3" />
        <circle
          cx="56"
          cy="56"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="stroke-primary transition-all duration-700"
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-2xl font-bold tabular-nums text-white">{pct}%</span>
      </div>
    </div>
  );
}

export default function IbadahDashboard({ day, summary, analytics, lang, onSelectDate }) {
  const t = LABELS[lang];
  const { resolved } = useTheme();
  const C = chartColors(resolved === "dark");

  const weeklyData = (analytics?.weekly?.days ?? []).map((d) => ({
    name: d.label,
    Score: d.score,
  }));

  const monthlyData = (analytics?.monthly?.days ?? []).map((d) => ({
    name: String(d.dayNum),
    Score: d.score,
  }));

  const monthDays = analytics?.monthly?.days ?? [];

  return (
    <div className="space-y-6">
      {/* Hero Summary (Today's Score, Activities, Streaks & Period Avg) */}
      <section className="card relative overflow-hidden border-emerald-600/20 bg-gradient-to-br from-emerald-950 via-[#0c3a34] to-[#0b4f49] p-5 text-white sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-0.5 text-xs font-medium text-amber-200">
              <Award size={13} aria-hidden />
              {t.overview.todayCompletion}
            </span>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {summary.score >= 80
                ? lang === "bn"
                  ? "মাশাআল্লাহ! চমৎকার ধারাবাহিকতা"
                  : "MashaAllah! Strong Spiritual Momentum"
                : summary.score >= 40
                  ? lang === "bn"
                    ? "ভালো অগ্রগতি, বাকি আমলগুলো সম্পন্ন করুন"
                    : "Good Progress, Keep Building Today"
                  : lang === "bn"
                    ? "বিসমিল্লাহ! আজকের ইবাদত শুরু করুন"
                    : "Bismillah! Begin Today's Worship"}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-emerald-100/85">
              <span>
                {t.overview.activitiesDone}: <strong className="text-white">{summary.activitiesCompleted}</strong>
              </span>
              <span>
                {t.overview.activitiesLeft}: <strong className="text-amber-200">{summary.activitiesRemaining}</strong>
              </span>
              <span>
                {t.common.weekly}: <strong className="text-white">{analytics?.weekly?.avgScore ?? 0}%</strong>
              </span>
              <span>
                {t.common.monthly}: <strong className="text-white">{analytics?.monthly?.avgScore ?? 0}%</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
            <Ring pct={summary.score} />
            <div className="space-y-1 text-xs text-emerald-100">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Flame size={15} className="text-amber-300" aria-hidden />
                {analytics?.streaks?.current ?? 0} {t.common.days}
              </div>
              <p>{t.common.streak}</p>
              <p className="text-emerald-200/80">
                {t.common.longestStreak}: {analytics?.streaks?.longest ?? 0} {t.common.days}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access Modules */}
      <WorshipModulesGrid day={day} summary={summary} analytics={analytics} lang={lang} />

      {/* Prayer-wise Streaks */}
      <section className="card p-4">
        <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Flame size={15} className="text-amber-500" aria-hidden />
          {t.salah.prayerStreaks}
        </h3>
        <PrayerStreaks salahStreaks={analytics?.salahStreaks} lang={lang} />
      </section>

      {/* Weekly & Monthly Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h3 className="mb-3 font-semibold text-ink">{t.analytics.weeklyChart}</h3>
          <div className="h-60">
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
          <div className="h-60">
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
