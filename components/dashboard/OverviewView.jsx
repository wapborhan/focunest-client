"use client";
import { Flame } from "lucide-react";
import OverviewCards from "./OverviewCards";
import PeriodFilter, { periodNote } from "./PeriodFilter";
import WorshipModulesGrid from "../ibadat/WorshipModulesGrid";
import PrayerStreaks from "../ibadat/PrayerStreaks";
import PrayerTimesBar from "../ibadat/PrayerTimesBar";
import { api } from "@/lib/client-api";
import { LABELS } from "@/lib/ibadat/constants";
import { useUrlFilters } from "@/lib/use-url-filters";
import { useLanguage } from "../layout/LanguageProvider";
/** The whole main dashboard: the period filter, five cards, worship modules, and prayer-wise streaks. */
export default function OverviewView({ data, preset, ibadat }) {
  const { update, pending } = useUrlFilters();
  const { lang } = useLanguage();
  return (
    <div className="space-y-6">
      <PeriodFilter preset={preset} range={data.range} update={update} />
      <div className={`transition-opacity duration-200 ${pending ? "opacity-60" : ""}`}><OverviewCards data={data} periodNote={periodNote(preset, lang)} /></div>
      {ibadat && (
        <>
          <PrayerTimesBar
            date={ibadat.day.date}
            lang={lang}
            city={ibadat.settings?.prayerCity}
            school={ibadat.settings?.prayerSchool}
            onChangeLocation={(patch) => api("/api/ibadat/settings", { method: "PUT", body: patch }).catch(() => {})}
          />
          <div className={`transition-opacity duration-200 ${pending ? "opacity-60" : ""}`}>
            <WorshipModulesGrid
              day={ibadat.day}
              summary={ibadat.summary}
              analytics={ibadat.analytics}
              rangeSummary={ibadat.rangeSummary}
              periodLabel={periodNote(preset, lang)}
              lang={lang}
            />
          </div>
          <section className="card p-4">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Flame size={15} className="text-amber-500" aria-hidden />
              {LABELS[lang].salah.prayerStreaks}
            </h3>
            <PrayerStreaks salahStreaks={ibadat.analytics?.salahStreaks} lang={lang} />
          </section>
        </>
      )}
    </div>
  );
}
