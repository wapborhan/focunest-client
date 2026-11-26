"use client";
import { Flame } from "lucide-react";
import { LABELS, PRAYERS } from "@/lib/ibadat/constants";

export default function PrayerStreaks({ salahStreaks = {}, lang = "en" }) {
  const t = LABELS[lang];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {PRAYERS.map((p) => {
        const st = salahStreaks[p.key] ?? { current: 0, longest: 0 };
        return (
          <div
            key={p.key}
            className="flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3 py-2"
          >
            <div>
              <p className="text-xs font-semibold text-ink">{lang === "bn" ? p.bn : p.en}</p>
              <p className="text-[11px] text-muted">
                {t.salah.best}: {st.longest} {t.common.days}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
              <Flame size={11} aria-hidden />
              {st.current}
            </span>
          </div>
        );
      })}
    </div>
  );
}
