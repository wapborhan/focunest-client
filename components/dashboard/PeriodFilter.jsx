"use client";
import { useState } from "react";
import DatePicker from "../ui/DatePicker";
import FilterBar from "../ui/FilterBar";
import { formatDhaka } from "@/lib/dates";
import { getMessages } from "@/lib/i18n";
import { useLanguage } from "../layout/LanguageProvider";

export const PRESETS = ["today", "week", "month", "year", "custom"];
const PRESET_KEY = {
  today: "today",
  week: "thisWeek",
  month: "thisMonth",
  year: "thisYear",
  custom: "custom",
};

/** Short label for the period, used in card notes. */
export const periodNote = (preset, lang = "en") => {
  const m = getMessages(lang);
  if (preset === "custom") return m.overview.customPeriod;
  const k = PRESET_KEY[preset];
  return k ? m.common[k] : m.overview.selectedPeriod;
};

/** Today / This week / This month / This year / Custom. Shared by both dashboards. `update` is the URL updater from useUrlFilters. */
export default function PeriodFilter({ preset, range, update }) {
  const [custom, setCustom] = useState({ from: range.from, to: range.to });
  const { lang, t } = useLanguage();
  const setCustomRange = (patch) => {
    const next = { ...custom, ...patch };
    setCustom(next);
    if (next.from && next.to && next.from <= next.to)
      update({ preset: "custom", from: next.from, to: next.to });
  };
  return (
    <FilterBar hint={periodNote(preset, lang)}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Date range"
            className="flex max-w-full overflow-x-auto rounded-2xl border border-line bg-surface p-1 shadow-sm"
          >
            {PRESETS.map((k) => (
              <button
                key={k}
                aria-pressed={preset === k}
                onClick={() =>
                  k === "custom"
                    ? update({
                        preset: "custom",
                        from: custom.from,
                        to: custom.to,
                      })
                    : update({ preset: k, from: "", to: "" })
                }
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  preset === k
                    ? "bg-gradient-to-br from-brand to-brand-dark text-white shadow-md shadow-brand/25"
                    : "text-muted hover:bg-brand-soft hover:text-primary"
                }`}
              >
                {t.common[PRESET_KEY[k]]}
              </button>
            ))}
          </div>
          {preset === "custom" && (
            <div className="card animate-fade-up grid max-w-md grid-cols-2 gap-3 py-1 px-4">
              <div className="flex gap-2 items-center justify-center">
                <span className="lbl">{t.common.from}</span>
                <DatePicker
                  aria-label="From date"
                  value={custom.from}
                  max={custom.to}
                  onChange={(v) => setCustomRange({ from: v })}
                />
              </div>
              <div className="flex gap-2 items-center justify-center">
                <span className="lbl">{t.common.to}</span>
                <DatePicker
                  aria-label="To date"
                  value={custom.to}
                  min={custom.from}
                  onChange={(v) => setCustomRange({ to: v })}
                />
              </div>
            </div>
          )}
          <div className="card animate-fade-up grid py-3 px-3">
            <p className="text-sm text-muted">
              {formatDhaka(range.from)} – {formatDhaka(range.to)}
            </p>
          </div>
        </div>
      </div>
    </FilterBar>
  );
}
