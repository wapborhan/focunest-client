import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

let rs, ibadat, IbadahDay, IbadahSettings;
const A = "ibadat-user-a";
const B = "ibadat-user-b";

beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ launchTimeout: 30000 }] });
  process.env.MONGODB_URI = rs.getUri();
  await (await import("@/lib/db")).connectDB();
  ibadat = await import("@/lib/services/ibadat");
  IbadahDay = (await import("@/lib/models/IbadahDay")).default;
  IbadahSettings = (await import("@/lib/models/IbadahSettings")).default;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (rs) await rs.stop();
});

beforeEach(async () => {
  await Promise.all([IbadahDay.deleteMany({}), IbadahSettings.deleteMany({})]);
});

describe("Ibadah Tracking System", () => {
  it("prevents duplicate daily records and keeps user data private", async () => {
    await ibadat.updateSalah(A, { date: "2026-11-20", prayer: "fajr", farz: "completed", farzTime: "05:15" });
    await ibadat.updateSalah(A, { date: "2026-11-20", prayer: "dhuhr", farz: "completed" });
    await ibadat.updateSalah(B, { date: "2026-11-20", prayer: "fajr", farz: "missed" });

    const countA = await IbadahDay.countDocuments({ userId: A, date: "2026-11-20" });
    expect(countA).toBe(1);

    const dayA = await ibadat.getDay(A, "2026-11-20");
    const dayB = await ibadat.getDay(B, "2026-11-20");
    expect(dayA.summary.farzCompleted).toBe(2);
    expect(dayA.day.salah.fajr.farzTime).toBe("05:15");
    expect(dayB.summary.farzCompleted).toBe(0);
    expect(dayB.summary.farzMissed).toBe(1);
  });

  it("tracks Farz, Sunnah, and Witr with rakat counts", async () => {
    await ibadat.updateSalah(A, { date: "2026-11-21", prayer: "fajr", farz: "completed" });
    await ibadat.updateSalah(A, { date: "2026-11-21", prayer: "fajr", sunnahKey: "before2", sunnahValue: true });
    await ibadat.updateSalah(A, { date: "2026-11-21", witr: { completed: true, rakats: 3 } });

    const res = await ibadat.getDay(A, "2026-11-21");
    expect(res.summary.farzCompleted).toBe(1);
    expect(res.summary.sunnahCompleted).toBe(1);
    expect(res.summary.witrCompleted).toBe(true);
    expect(res.day.salah.witr.rakats).toBe(3);
  });

  it("tracks Sawm categories, Sahri/Iftar, and monthly fasting stats", async () => {
    await ibadat.updateSawm(A, {
      date: "2026-11-10",
      type: "ramadan",
      status: "completed",
      sahri: true,
      iftar: true,
      voluntaryTag: "",
      note: "Alhamdulillah",
    });
    await ibadat.updateSawm(A, {
      date: "2026-11-12",
      type: "voluntary",
      status: "completed",
      sahri: true,
      iftar: true,
      voluntaryTag: "monday_thursday",
      note: "",
    });
    await ibadat.updateSawm(A, {
      date: "2026-11-13",
      type: "qaza",
      status: "excused",
      sahri: false,
      iftar: false,
      voluntaryTag: "",
      note: "Traveling",
    });

    const analytics = await ibadat.getAnalytics(A, { date: "2026-11-15", month: "2026-11" });
    expect(analytics.monthly.sawm.totalCompleted).toBe(2);
    expect(analytics.monthly.sawm.ramadanCompleted).toBe(1);
    expect(analytics.monthly.sawm.voluntaryCompleted).toBe(1);
    expect(analytics.monthly.sawm.excused).toBe(1);
  });

  it("tracks Dhikr counts, targets, resets, and custom Dhikr", async () => {
    await ibadat.updateDhikr(A, { date: "2026-11-22", key: "subhanallah", action: "increment", delta: 33 });
    await ibadat.updateDhikr(A, { date: "2026-11-22", key: "alhamdulillah", action: "increment", delta: 10 });
    await ibadat.updateDhikr(A, { date: "2026-11-22", key: "alhamdulillah", action: "reset" });
    await ibadat.updateDhikr(A, { date: "2026-11-22", key: "subhanallah", action: "target", target: 100 });

    const settings = await ibadat.updateSettings(A, {
      addCustomDhikr: { en: "Ya Hayyu Ya Qayyum", bn: "ইয়া হাইয়্যু ইয়া কাইয়্যুম", defaultTarget: 100 },
    });
    expect(settings.customDhikrs).toHaveLength(1);

    const day = await ibadat.getDay(A, "2026-11-22");
    expect(day.summary.dhikrTotal).toBe(33);
    expect(day.day.dhikr.items.find((i) => i.key === "subhanallah").target).toBe(100);
  });

  it("tracks Daily Amal and computes consecutive streaks accurately", async () => {
    await ibadat.updateAmal(A, { date: "2026-11-20", key: "quran_recitation", completed: true });
    await ibadat.updateAmal(A, { date: "2026-11-21", key: "tahajjud", completed: true });
    await ibadat.updateAmal(A, { date: "2026-11-22", key: "sadaqah", completed: true });
    // Gap on 2026-11-23
    await ibadat.updateAmal(A, { date: "2026-11-24", key: "making_dua", completed: true });
    await ibadat.updateAmal(A, { date: "2026-11-25", key: "making_dua", completed: true });

    const analytics = await ibadat.getAnalytics(A, { date: "2026-11-25", month: "2026-11" });
    expect(analytics.streaks.current).toBe(2);
    expect(analytics.streaks.longest).toBe(3);
  });
});
