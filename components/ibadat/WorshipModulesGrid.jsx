"use client";
import Link from "next/link";
import { ArrowRight, HeartHandshake, MoonStar, Sparkles, UtensilsCrossed } from "lucide-react";
import { LABELS } from "@/lib/ibadat/constants";

export default function WorshipModulesGrid({ day, summary, analytics, rangeSummary, periodLabel, lang = "en" }) {
  const t = LABELS[lang];
  const isRangeMode = Boolean(rangeSummary && !(rangeSummary.daysCount === 1 && rangeSummary.from === day.date));

  const salahTodayPct = Math.round((summary.farzCompleted / 5) * 100);
  const sawmTodayPct = day.sawm.status === "completed" ? 100 : 0;
  const dhikrTodayPct = Math.min(100, Math.round((summary.dhikrTotal / (summary.dhikrGoal || 1)) * 100));
  const amalTodayPct = Math.min(100, Math.round((summary.amalCount / (summary.amalGoal || 1)) * 100));

  const modules = isRangeMode
    ? [
        {
          id: "salah",
          icon: MoonStar,
          title: t.tabs.salah,
          badge: `${rangeSummary.salah.pct}%`,
          stat: `${rangeSummary.salah.completed} / ${rangeSummary.salah.target} ${lang === "bn" ? "ফরজ" : "Farz"}`,
          meta: periodLabel ?? `${rangeSummary.daysCount} ${t.common.days}`,
          pct: rangeSummary.salah.pct,
        },
        {
          id: "sawm",
          icon: UtensilsCrossed,
          title: t.tabs.sawm,
          badge: `${rangeSummary.sawm.pct}%`,
          stat: `${rangeSummary.sawm.completed} ${t.common.days} ${t.common.completed}`,
          meta: periodLabel ?? `${rangeSummary.daysCount} ${t.common.days}`,
          pct: rangeSummary.sawm.pct,
        },
        {
          id: "dhikr",
          icon: Sparkles,
          title: t.tabs.dhikr,
          badge: `${rangeSummary.dhikr.pct}%`,
          stat: `${rangeSummary.dhikr.total} / ${rangeSummary.dhikr.target}`,
          meta: periodLabel ?? `${rangeSummary.daysCount} ${t.common.days}`,
          pct: rangeSummary.dhikr.pct,
        },
        {
          id: "amal",
          icon: HeartHandshake,
          title: t.tabs.amal,
          badge: `${rangeSummary.amal.pct}%`,
          stat: `${rangeSummary.amal.total} / ${rangeSummary.amal.target}`,
          meta: periodLabel ?? `${rangeSummary.daysCount} ${t.common.days}`,
          pct: rangeSummary.amal.pct,
        },
      ]
    : [
        {
          id: "salah",
          icon: MoonStar,
          title: t.tabs.salah,
          badge: `${salahTodayPct}%`,
          stat: `${summary.farzCompleted}/5 ${lang === "bn" ? "ফরজ" : "Farz"}`,
          meta: `${t.common.monthly}: ${analytics?.monthly?.farzCompleted ?? 0} ${lang === "bn" ? "ফরজ" : "Farz"}`,
          pct: salahTodayPct,
        },
        {
          id: "sawm",
          icon: UtensilsCrossed,
          title: t.tabs.sawm,
          badge: `${sawmTodayPct}%`,
          stat:
            day.sawm.type === "none"
              ? t.sawm.none
              : `${t.sawm[day.sawm.type] ?? day.sawm.type} · ${t.common[day.sawm.status] ?? day.sawm.status}`,
          meta: `${t.sawm.totalCompleted}: ${analytics?.monthly?.sawm?.allTimeCompleted ?? 0}`,
          pct: sawmTodayPct,
        },
        {
          id: "dhikr",
          icon: Sparkles,
          title: t.tabs.dhikr,
          badge: `${dhikrTodayPct}%`,
          stat: `${summary.dhikrTotal} / ${summary.dhikrGoal}`,
          meta: `${t.common.monthly}: ${analytics?.monthly?.dhikrTotal ?? 0}`,
          pct: dhikrTodayPct,
        },
        {
          id: "amal",
          icon: HeartHandshake,
          title: t.tabs.amal,
          badge: `${amalTodayPct}%`,
          stat: `${summary.amalCount} / ${summary.amalGoal}`,
          meta: `${t.common.monthly}: ${analytics?.monthly?.amalTotal ?? 0} ${t.common.completed}`,
          pct: amalTodayPct,
        },
      ];

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted">{t.overview.quickAccess}</h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {modules.map((m) => {
          const Icon = m.icon;
          const r = 15;
          const c = 2 * Math.PI * r;
          const offset = c - (Math.min(100, Math.max(0, m.pct)) / 100) * c;
          return (
            <Link
              key={m.id}
              href={`/ibadat/${m.id}?date=${day.date}`}
              className="card card-hover group relative flex items-center justify-between gap-3 overflow-hidden p-3.5 transition-all hover:border-primary/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary transition group-hover:scale-105">
                  <Icon size={18} aria-hidden />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="truncate text-sm font-semibold text-ink">{m.title}</h4>
                    <ArrowRight
                      size={13}
                      aria-hidden
                      className="shrink-0 text-primary opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </div>
                  <p className="text-sm font-bold tabular-nums text-primary">{m.stat}</p>
                  <p className="text-[11px] leading-snug text-muted">{m.meta}</p>
                </div>
              </div>

              <div className="relative grid h-11 w-11 shrink-0 place-items-center">
                <svg className="-rotate-90" width="44" height="44" viewBox="0 0 38 38" aria-hidden>
                  <circle cx="19" cy="19" r={r} fill="none" strokeWidth="3.5" className="stroke-surface-3" />
                  <circle
                    cx="19"
                    cy="19"
                    r={r}
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={offset}
                    className="stroke-primary transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-[10px] font-bold tabular-nums text-ink">{m.badge}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
