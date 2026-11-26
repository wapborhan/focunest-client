import { describe, it, expect } from "vitest";
import { computeDaySummary, computeSalahStreaks, normalizeDay, normalizeSettings } from "@/lib/services/ibadat";
import {
  aladhanTimingsToWindows,
  BD_CITIES,
  computePrayerTimes,
  getCurrentAndNextSalah,
} from "@/lib/ibadat/prayer-times";
import { en } from "@/lib/i18n/en";
import { bn } from "@/lib/i18n/bn";
import { getBanglaDate, getHijriDate } from "@/lib/calendar-dates";
import {
  updateSalahSchema,
  updateSawmSchema,
  updateDhikrSchema,
  updateAmalSchema,
  addReadingSchema,
  deleteReadingSchema,
  createBookSchema,
  updateBookSchema,
  updateSettingsSchema,
} from "@/lib/schemas/ibadat";

describe("Ibadah pure unit tests & schemas", () => {
  it("normalizes empty day and computes 0% score", () => {
    const settings = normalizeSettings(null);
    const day = normalizeDay(null, "2026-11-26");
    const summary = computeDaySummary(day, settings);

    expect(summary.score).toBe(0);
    expect(summary.farzCompleted).toBe(0);
    expect(summary.activitiesCompleted).toBe(0);
    expect(summary.activitiesRemaining).toBe(8);
  });

  it("computes 100% score when all Farz, Sunnah, Witr, Dhikr goal, and Amal goal are completed", () => {
    const settings = normalizeSettings({ dhikrDailyGoal: 100, amalDailyGoal: 2 });
    const day = normalizeDay(
      {
        date: "2026-11-26",
        salah: {
          fajr: { farz: "completed", sunnah: { before2: true } },
          dhuhr: { farz: "completed", sunnah: { before4: true, after2: true } },
          asr: { farz: "completed", sunnah: { before4: true } },
          maghrib: { farz: "completed", sunnah: { after2: true } },
          isha: { farz: "completed", sunnah: { after2: true } },
          witr: { completed: true, rakats: 3 },
        },
        dhikr: { items: [{ key: "subhanallah", count: 100, target: 100 }], totalCount: 100 },
        amal: { completedKeys: ["quran_recitation", "making_dua"] },
      },
      "2026-11-26"
    );
    const summary = computeDaySummary(day, settings);
    expect(summary.score).toBe(100);
    expect(summary.activitiesRemaining).toBe(0);
    expect(summary.hasActivity).toBe(true);
  });

  it("validates Salah, Sawm, Dhikr, Amal, and Settings schemas", () => {
    expect(updateSalahSchema.parse({ date: "2026-11-26", prayer: "fajr", farz: "jamaat" })).toBeTruthy();
    expect(updateSalahSchema.parse({ date: "2026-11-26", prayer: "dhuhr", farz: "awwal" })).toBeTruthy();
    expect(updateSalahSchema.parse({ date: "2026-11-26", prayer: "asr", farz: "late" })).toBeTruthy();
    expect(updateSalahSchema.parse({ date: "2026-11-26", prayer: "fajr", sunnahKey: "before2", sunnahValue: "completed" })).toBeTruthy();
    expect(updateSalahSchema.parse({ date: "2026-11-26", prayer: "fajr", sunnahKey: "before2", sunnahValue: "missed" })).toBeTruthy();
    expect(
      updateSawmSchema.parse({
        date: "2026-11-26",
        type: "voluntary",
        status: "completed",
        sahri: true,
        iftar: true,
        voluntaryTag: "monday_thursday",
        note: "",
      })
    ).toBeTruthy();
    expect(
      updateDhikrSchema.parse({ date: "2026-11-26", key: "subhanallah", action: "increment", delta: 1 })
    ).toBeTruthy();
    expect(updateAmalSchema.parse({ date: "2026-11-26", key: "tahajjud", completed: true })).toBeTruthy();
    expect(
      addReadingSchema.parse({
        date: "2026-11-27",
        category: "quran",
        source: "Surah Al-Kahf",
        pages: 12,
        minutes: 25,
        note: "Ayah 1-50",
      })
    ).toBeTruthy();
    expect(deleteReadingSchema.parse({ date: "2026-11-27", id: "rd_123" })).toBeTruthy();
    expect(
      createBookSchema.parse({
        title: "Ar-Raheeq Al-Makhtum",
        author: "Safiur Rahman Mubarakpuri",
        category: "islamic_book",
        totalPages: 600,
        purchaseAmount: 450,
      })
    ).toBeTruthy();
    expect(updateBookSchema.parse({ id: "book_1", readPages: 120 })).toBeTruthy();
    expect(updateSettingsSchema.parse({ language: "bn", dhikrDailyGoal: 500 })).toBeTruthy();
  });

  it("computes prayer times and detects current and next Salah", () => {
    const times = computePrayerTimes("2026-11-26");
    expect(times.fajr.start).toBeLessThan(times.dhuhr.start);
    expect(times.dhuhr.start).toBeLessThan(times.asr.start);
    expect(times.asr.start).toBeLessThan(times.maghrib.start);
    expect(times.maghrib.start).toBeLessThan(times.isha.start);

    const evening = getCurrentAndNextSalah(times, times.isha.start + 15);
    expect(evening.current?.key).toBe("isha");
    expect(evening.next.key).toBe("fajr");

    const parsed = aladhanTimingsToWindows({
      Fajr: "05:01",
      Sunrise: "06:20",
      Dhuhr: "11:50",
      Asr: "15:35",
      Maghrib: "17:15",
      Isha: "18:35",
    });
    expect(parsed.fajr.start).toBe(301);
    expect(parsed.maghrib.startLabel).toBe("5:15 PM");
    expect(BD_CITIES.length).toBeGreaterThanOrEqual(8);
  });

  it("computes prayer-wise Salah streaks", () => {
    const byDate = new Map([
      ["2026-11-24", { day: normalizeDay({ salah: { fajr: { farz: "jamaat" }, isha: { farz: "awwal" } } }, "2026-11-24") }],
      ["2026-11-25", { day: normalizeDay({ salah: { fajr: { farz: "late" }, isha: { farz: "missed" } } }, "2026-11-25") }],
      ["2026-11-26", { day: normalizeDay({ salah: { fajr: { farz: "awwal" } } }, "2026-11-26") }],
    ]);
    const streaks = computeSalahStreaks(byDate, "2026-11-26");
    expect(streaks.fajr).toEqual({ current: 3, longest: 3 });
    expect(streaks.isha).toEqual({ current: 0, longest: 1 });
    expect(streaks.dhuhr).toEqual({ current: 0, longest: 0 });
  });

  it("computes Bangla and Hijri calendar dates", () => {
    expect(getBanglaDate("2026-11-27", "en")).toBe("12 Agrahayan 1433");
    expect(getBanglaDate("2026-11-27", "bn")).toBe("১২ অগ্রহায়ণ ১৪৩৩");
    expect(getBanglaDate("2026-04-14", "en")).toBe("1 Boishakh 1433");
    expect(getHijriDate(new Date("2026-11-27T00:00:00+06:00"), "en")).toBeTruthy();
  });

  it("keeps centralized en and bn i18n dictionaries in key parity", () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
    for (const section of Object.keys(en)) {
      if (typeof en[section] === "object" && !Array.isArray(en[section])) {
        expect(Object.keys(bn[section]).sort()).toEqual(Object.keys(en[section]).sort());
      }
    }
  });
});
