import "server-only";
import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import IbadahDay from "@/lib/models/IbadahDay";
import IbadahSettings from "@/lib/models/IbadahSettings";
import IbadahBook from "@/lib/models/IbadahBook";
import { DEFAULT_AMALS, DEFAULT_DHIKRS, getPrayerSunnahs, PRAYERS } from "@/lib/ibadat/constants";
import { addDays, daysInMonth, dhakaToday, shiftMonth } from "@/lib/dates";

const TOTAL_SUNNAH_SLOTS = PRAYERS.reduce((sum, p) => sum + p.sunnah.length, 0); // 6
const FARZ_PERFORMED = new Set(["jamaat", "awwal", "late", "completed"]);

function normSunnahVal(v) {
  if (v === true || v === "completed") return "completed";
  if (v === "missed") return "missed";
  return "none";
}

function normSunnahMap(m) {
  const out = {};
  const obj = mapToObj(m);
  for (const [k, v] of Object.entries(obj)) {
    out[k] = normSunnahVal(v);
  }
  return out;
}

function mapToObj(m) {
  if (!m) return {};
  if (m instanceof Map) return Object.fromEntries(m.entries());
  return { ...m };
}

export function normalizeSettings(doc) {
  return {
    language: doc?.language === "bn" ? "bn" : "en",
    prayerCity: doc?.prayerCity ?? "dhaka",
    prayerSchool: doc?.prayerSchool === 0 ? 0 : 1,
    dhikrDailyGoal: doc?.dhikrDailyGoal ?? 300,
    dhikrTargets: mapToObj(doc?.dhikrTargets),
    customDhikrs: (doc?.customDhikrs ?? []).map((d) => ({
      key: d.key,
      en: d.en,
      bn: d.bn || d.en,
      defaultTarget: d.defaultTarget ?? 33,
      custom: true,
    })),
    amalDailyGoal: doc?.amalDailyGoal ?? 6,
    readingDailyGoalMinutes: doc?.readingDailyGoalMinutes ?? 20,
    customAmals: (doc?.customAmals ?? []).map((a) => ({
      key: a.key,
      en: a.en,
      bn: a.bn || a.en,
      custom: true,
    })),
  };
}

export function normalizeDay(doc, date) {
  const s = doc?.salah ?? {};
  const salah = {};
  for (const p of PRAYERS) {
    const entry = s[p.key] ?? {};
    salah[p.key] = {
      farz: entry.farz ?? "none",
      farzTime: entry.farzTime ?? "",
      sunnah: normSunnahMap(entry.sunnah),
    };
  }
  salah.witr = {
    completed: Boolean(s.witr?.completed),
    rakats: s.witr?.rakats ?? 3,
  };

  const sawm = {
    type: doc?.sawm?.type ?? "none",
    status: doc?.sawm?.status ?? "none",
    sahri: Boolean(doc?.sawm?.sahri),
    iftar: Boolean(doc?.sawm?.iftar),
    voluntaryTag: doc?.sawm?.voluntaryTag ?? "",
    note: doc?.sawm?.note ?? "",
  };

  const dhikrItems = (doc?.dhikr?.items ?? []).map((i) => ({
    key: i.key,
    count: i.count ?? 0,
    target: i.target ?? 33,
  }));
  const dhikrTotal = dhikrItems.reduce((sum, i) => sum + i.count, 0);

  const amalKeys = Array.from(new Set(doc?.amal?.completedKeys ?? []));

  const readingEntries = (doc?.reading?.entries ?? []).map((r) => ({
    id: r.id,
    bookId: r.bookId ?? "",
    category: r.category,
    source: r.source ?? "",
    pages: r.pages ?? 0,
    minutes: r.minutes ?? 0,
    note: r.note ?? "",
  }));
  const readingTotalMinutes = readingEntries.reduce((s, r) => s + r.minutes, 0);
  const readingTotalPages = readingEntries.reduce((s, r) => s + r.pages, 0);

  return {
    date: doc?.date ?? date,
    salah,
    sawm,
    dhikr: { items: dhikrItems, totalCount: dhikrTotal },
    amal: { completedKeys: amalKeys },
    reading: {
      entries: readingEntries,
      totalMinutes: readingTotalMinutes,
      totalPages: readingTotalPages,
    },
  };
}

export function computeDaySummary(day, settings) {
  let farzCompleted = 0;
  let farzMissed = 0;
  let sunnahCompleted = 0;
  let sunnahTotal = 0;

  for (const p of PRAYERS) {
    const entry = day.salah[p.key];
    if (FARZ_PERFORMED.has(entry.farz)) farzCompleted += 1;
    if (entry.farz === "missed") farzMissed += 1;
    const sunnahs = getPrayerSunnahs(p, day.date);
    sunnahTotal += sunnahs.length;
    for (const sn of sunnahs) {
      if (entry.sunnah?.[sn.key] === "completed") sunnahCompleted += 1;
    }
  }
  const witrDone = day.salah.witr.completed ? 1 : 0;

  const dhikrGoal = settings.dhikrDailyGoal || 300;
  const dhikrRatio = Math.min(1, day.dhikr.totalCount / dhikrGoal);

  const amalGoal = settings.amalDailyGoal || 6;
  const amalCount = day.amal.completedKeys.length;
  const amalRatio = Math.min(1, amalCount / amalGoal);

  const sawmActive = day.sawm.type !== "none";
  const sawmCompleted =
    sawmActive &&
    (day.sawm.status === "completed" || day.sawm.status === "excused");

  // Weighted Ibadah Score (0 - 100)
  // Farz: 50 pts (10 per prayer)
  // Sunnah + Witr: 15 pts
  // Dhikr: 15 pts
  // Daily Amal: 20 pts
  const farzScore = (farzCompleted / 5) * 50;
  const sunnahWitrScore =
    ((sunnahCompleted + witrDone) / ((sunnahTotal || TOTAL_SUNNAH_SLOTS) + 1)) * 15;
  const dhikrScore = dhikrRatio * 15;
  const amalScore = amalRatio * 20;
  const score = Math.round(
    farzScore + sunnahWitrScore + dhikrScore + amalScore,
  );

  const hasActivity =
    farzCompleted > 0 ||
    sunnahCompleted > 0 ||
    witrDone > 0 ||
    day.dhikr.totalCount > 0 ||
    amalCount > 0 ||
    day.reading.totalMinutes > 0 ||
    day.reading.totalPages > 0 ||
    (sawmActive && day.sawm.status === "completed");

  const coreActivitiesTotal = 5 + 1 + 1 + 1 + (sawmActive ? 1 : 0); // 5 Farz + Witr + Dhikr Goal + Amal Goal (+ Sawm if active)
  const coreActivitiesDone =
    farzCompleted +
    witrDone +
    (day.dhikr.totalCount >= dhikrGoal ? 1 : 0) +
    (amalCount >= amalGoal ? 1 : 0) +
    (sawmCompleted ? 1 : 0);

  return {
    score,
    hasActivity,
    farzCompleted,
    farzMissed,
    sunnahCompleted,
    sunnahTotal: sunnahTotal || TOTAL_SUNNAH_SLOTS,
    witrCompleted: Boolean(witrDone),
    dhikrTotal: day.dhikr.totalCount,
    dhikrGoal,
    amalCount,
    amalGoal,
    readingMinutes: day.reading.totalMinutes,
    readingPages: day.reading.totalPages,
    readingGoalMinutes: settings.readingDailyGoalMinutes || 20,
    sawmActive,
    sawmCompleted,
    activitiesCompleted: coreActivitiesDone,
    activitiesRemaining: Math.max(0, coreActivitiesTotal - coreActivitiesDone),
  };
}

export async function getOrCreateSettings(userId) {
  await connectDB();
  let doc = await IbadahSettings.findOne({ userId }).lean();
  if (!doc) {
    doc = await IbadahSettings.create({ userId });
    doc = doc.toObject();
  }
  return normalizeSettings(doc);
}

export async function updateSettings(userId, input) {
  await connectDB();
  const doc = await IbadahSettings.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, new: true },
  );

  if (input.language) doc.language = input.language;
  if (input.prayerCity) doc.prayerCity = input.prayerCity;
  if (input.prayerSchool !== undefined) doc.prayerSchool = input.prayerSchool;
  if (input.dhikrDailyGoal !== undefined)
    doc.dhikrDailyGoal = input.dhikrDailyGoal;
  if (input.amalDailyGoal !== undefined)
    doc.amalDailyGoal = input.amalDailyGoal;
  if (input.readingDailyGoalMinutes !== undefined)
    doc.readingDailyGoalMinutes = input.readingDailyGoalMinutes;

  if (input.addCustomDhikr) {
    const slug = `custom_${Date.now().toString(36)}`;
    doc.customDhikrs.push({
      key: slug,
      en: input.addCustomDhikr.en,
      bn: input.addCustomDhikr.bn || input.addCustomDhikr.en,
      defaultTarget: input.addCustomDhikr.defaultTarget ?? 33,
    });
  }
  if (input.removeCustomDhikrKey) {
    doc.customDhikrs = doc.customDhikrs.filter(
      (d) => d.key !== input.removeCustomDhikrKey,
    );
  }

  if (input.addCustomAmal) {
    const slug = `custom_${Date.now().toString(36)}`;
    doc.customAmals.push({
      key: slug,
      en: input.addCustomAmal.en,
      bn: input.addCustomAmal.bn || input.addCustomAmal.en,
    });
  }
  if (input.removeCustomAmalKey) {
    doc.customAmals = doc.customAmals.filter(
      (a) => a.key !== input.removeCustomAmalKey,
    );
  }

  await doc.save();
  return normalizeSettings(doc.toObject());
}

export async function getDay(userId, date = dhakaToday()) {
  await connectDB();
  const [doc, settings] = await Promise.all([
    IbadahDay.findOne({ userId, date }).lean(),
    getOrCreateSettings(userId),
  ]);
  const day = normalizeDay(doc, date);
  return { day, settings, summary: computeDaySummary(day, settings) };
}

export async function updateSalah(userId, input) {
  await connectDB();
  const { date, prayer, farz, farzTime, sunnahKey, sunnahValue, witr } = input;
  const setFields = {};

  if (prayer) {
    if (farz !== undefined) setFields[`salah.${prayer}.farz`] = farz;
    if (farzTime !== undefined)
      setFields[`salah.${prayer}.farzTime`] = farzTime;
    if (sunnahKey !== undefined && sunnahValue !== undefined) {
      setFields[`salah.${prayer}.sunnah.${sunnahKey}`] =
        normSunnahVal(sunnahValue);
    }
  }
  if (witr !== undefined) {
    setFields["salah.witr.completed"] = witr.completed;
    if (witr.rakats !== undefined) setFields["salah.witr.rakats"] = witr.rakats;
  }

  const doc = await IbadahDay.findOneAndUpdate(
    { userId, date },
    { $set: setFields, $setOnInsert: { userId, date } },
    { upsert: true, new: true },
  ).lean();

  const settings = await getOrCreateSettings(userId);
  const day = normalizeDay(doc, date);
  return { day, summary: computeDaySummary(day, settings) };
}

export async function updateSawm(userId, input) {
  await connectDB();
  const { date, type, status, sahri, iftar, voluntaryTag, note } = input;

  const doc = await IbadahDay.findOneAndUpdate(
    { userId, date },
    {
      $set: {
        "sawm.type": type,
        "sawm.status": status,
        "sawm.sahri": sahri,
        "sawm.iftar": iftar,
        "sawm.voluntaryTag": voluntaryTag,
        "sawm.note": note,
      },
      $setOnInsert: { userId, date },
    },
    { upsert: true, new: true },
  ).lean();

  const settings = await getOrCreateSettings(userId);
  const day = normalizeDay(doc, date);
  return { day, summary: computeDaySummary(day, settings) };
}

export async function updateDhikr(userId, input) {
  await connectDB();
  const { date, key, action, delta = 1, count = 0, target } = input;

  let doc = await IbadahDay.findOne({ userId, date });
  if (!doc) {
    doc = new IbadahDay({ userId, date });
  }
  const settings = await getOrCreateSettings(userId);
  const defaultTarget =
    settings.dhikrTargets?.[key] ??
    DEFAULT_DHIKRS.find((d) => d.key === key)?.defaultTarget ??
    settings.customDhikrs.find((d) => d.key === key)?.defaultTarget ??
    33;

  const items = doc.dhikr?.items ?? [];
  let item = items.find((i) => i.key === key);
  if (!item) {
    items.push({ key, count: 0, target: target ?? defaultTarget });
    item = items[items.length - 1];
  }

  if (action === "increment") {
    item.count += delta;
  } else if (action === "set") {
    item.count = count;
  } else if (action === "reset") {
    item.count = 0;
  } else if (action === "target" && target !== undefined) {
    item.target = target;
    await IbadahSettings.findOneAndUpdate(
      { userId },
      { $set: { [`dhikrTargets.${key}`]: target }, $setOnInsert: { userId } },
      { upsert: true },
    );
  }

  doc.dhikr.items = items;
  doc.dhikr.totalCount = items.reduce((sum, i) => sum + (i.count ?? 0), 0);
  await doc.save();

  const day = normalizeDay(doc.toObject(), date);
  return { day, summary: computeDaySummary(day, settings) };
}

export async function updateAmal(userId, input) {
  await connectDB();
  const { date, key, completed } = input;

  const updateOp = completed
    ? {
        $addToSet: { "amal.completedKeys": key },
        $setOnInsert: { userId, date },
      }
    : { $pull: { "amal.completedKeys": key }, $setOnInsert: { userId, date } };

  const doc = await IbadahDay.findOneAndUpdate({ userId, date }, updateOp, {
    upsert: true,
    new: true,
  }).lean();
  const settings = await getOrCreateSettings(userId);
  const day = normalizeDay(doc, date);
  return { day, summary: computeDaySummary(day, settings) };
}

export async function addReadingEntry(userId, input) {
  await connectDB();
  const { date, category, source, bookId, pages, minutes, note } = input;

  let book = null;
  if (bookId) {
    book = await IbadahBook.findOne({ _id: bookId, userId });
    if (!book) {
      throw new ApiError(404, "not_found", "Book not found");
    }
    const remaining = Math.max(0, (book.totalPages || 0) - (book.readPages ?? 0));
    if (pages > remaining) {
      throw new ApiError(
        400,
        "exceeds_total_pages",
        remaining === 0
          ? `You have already finished "${book.title}". Click Read Again to start a new reading.`
          : `Cannot log ${pages} pages — only ${remaining} of ${book.totalPages} pages left in "${book.title}".`
      );
    }
  }

  const entry = {
    id: `rd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    bookId: bookId || "",
    category,
    source,
    pages,
    minutes,
    note,
  };

  let doc = await IbadahDay.findOne({ userId, date });
  if (!doc) doc = new IbadahDay({ userId, date });
  doc.reading.entries.push(entry);
  doc.reading.totalMinutes = doc.reading.entries.reduce(
    (s, r) => s + (r.minutes ?? 0),
    0,
  );
  doc.reading.totalPages = doc.reading.entries.reduce(
    (s, r) => s + (r.pages ?? 0),
    0,
  );
  await doc.save();

  if (book && pages > 0) {
    book.readPages = (book.readPages ?? 0) + pages;
    await book.save();
  }

  const settings = await getOrCreateSettings(userId);
  const day = normalizeDay(doc.toObject(), date);
  return { day, summary: computeDaySummary(day, settings) };
}

function normalizeBook(b) {
  const total = b.totalPages || 1;
  const read = Math.min(total, b.readPages ?? 0);
  return {
    id: String(b._id),
    title: b.title,
    author: b.author ?? "",
    category: b.category,
    totalPages: total,
    readPages: read,
    purchaseAmount: b.purchaseAmount ?? 0,
    readCount: b.readCount ?? 0,
    percent: Math.min(100, Math.round((read / total) * 100)),
    isDefault: Boolean(b.isDefault) || b.title.trim().toLowerCase() === "al-quran",
  };
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listBooks(userId) {
  await connectDB();
  let docs = await IbadahBook.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean();
  const hasQuran = docs.some((b) => b.isDefault || b.title.trim().toLowerCase() === "al-quran");
  if (!hasQuran) {
    const quran = await IbadahBook.create({
      userId,
      title: "Al-Quran",
      category: "islamic_book",
      totalPages: 604,
      readPages: 0,
      isDefault: true,
    });
    docs = [quran.toObject(), ...docs];
  }
  return docs.map(normalizeBook);
}

export async function createBook(userId, input) {
  await connectDB();
  const title = input.title.trim();
  const existing = await IbadahBook.findOne({
    userId,
    category: input.category,
    title: { $regex: new RegExp(`^${escapeRegex(title)}$`, "i") },
  }).lean();
  if (existing) {
    throw new ApiError(409, "duplicate", "This book is already in your library");
  }
  const readPages = Math.min(input.totalPages, input.readPages ?? 0);
  const doc = await IbadahBook.create({ userId, ...input, title, readPages });
  return normalizeBook(doc.toObject());
}

export async function updateBook(userId, { id, action, readPages, totalPages, title, author, category, purchaseAmount }) {
  await connectDB();
  const doc = await IbadahBook.findOne({ _id: id, userId }).lean();
  if (!doc) {
    throw new ApiError(404, "not_found", "Book not found");
  }
  if (action === "read_again") {
    const completedCycle = (doc.readPages ?? 0) >= (doc.totalPages || 1) ? 1 : 0;
    const updated = await IbadahBook.findOneAndUpdate(
      { _id: id, userId },
      { $set: { readPages: 0 }, $inc: { readCount: completedCycle } },
      { new: true }
    ).lean();
    return updated ? normalizeBook(updated) : null;
  }
  const isDefault = Boolean(doc.isDefault) || doc.title?.trim().toLowerCase() === "al-quran";
  if (isDefault) {
    throw new ApiError(400, "protected", "Default Al-Quran book cannot be updated");
  }
  const nextTotal = totalPages ?? doc.totalPages ?? 1;
  const nextRead = readPages !== undefined ? readPages : (doc.readPages ?? 0);
  const update = {
    ...(title !== undefined ? { title } : {}),
    ...(author !== undefined ? { author } : {}),
    ...(category !== undefined ? { category } : {}),
    ...(totalPages !== undefined ? { totalPages } : {}),
    ...(purchaseAmount !== undefined ? { purchaseAmount } : {}),
    readPages: Math.min(nextTotal, Math.max(0, nextRead)),
  };
  const updated = await IbadahBook.findOneAndUpdate(
    { _id: id, userId },
    { $set: update },
    { new: true, runValidators: true }
  ).lean();
  return updated ? normalizeBook(updated) : null;
}

export async function deleteBook(userId, id) {
  await connectDB();
  const doc = await IbadahBook.findOne({ _id: id, userId }).lean();
  if (doc?.isDefault || doc?.title?.trim().toLowerCase() === "al-quran") {
    throw new ApiError(400, "protected", "Default Al-Quran book cannot be deleted");
  }
  await IbadahBook.deleteOne({ _id: id, userId });
  return { deleted: true };
}

export async function getBookReadingHistory(userId, bookId) {
  await connectDB();
  const book = await IbadahBook.findOne({ _id: bookId, userId }).lean();
  if (!book) {
    throw new ApiError(404, "not_found", "Book not found");
  }
  const normalizedTitle = book.title.trim().toLowerCase();
  const days = await IbadahDay.find({
    userId,
    "reading.entries.0": { $exists: true },
  })
    .sort({ date: -1 })
    .select("date reading.entries")
    .lean();

  const logs = [];
  for (const d of days) {
    const entries = d.reading?.entries ?? [];
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const e = entries[i];
      const matchesId = e.bookId && e.bookId === String(book._id);
      const matchesTitle = !e.bookId && (e.source ?? "").trim().toLowerCase() === normalizedTitle;
      if (matchesId || matchesTitle) {
        logs.push({
          id: e.id,
          date: d.date,
          category: e.category,
          source: e.source,
          pages: e.pages ?? 0,
          minutes: e.minutes ?? 0,
          note: e.note ?? "",
        });
      }
    }
  }

  return {
    book: normalizeBook(book),
    logs,
    totalPagesLogged: logs.reduce((s, l) => s + l.pages, 0),
    totalMinutesLogged: logs.reduce((s, l) => s + l.minutes, 0),
  };
}

export async function deleteReadingEntry(userId, { date, id }) {
  await connectDB();
  const doc = await IbadahDay.findOne({ userId, date });
  if (!doc) return getDay(userId, date);

  doc.reading.entries = doc.reading.entries.filter((r) => r.id !== id);
  doc.reading.totalMinutes = doc.reading.entries.reduce(
    (s, r) => s + (r.minutes ?? 0),
    0,
  );
  doc.reading.totalPages = doc.reading.entries.reduce(
    (s, r) => s + (r.pages ?? 0),
    0,
  );
  await doc.save();

  const settings = await getOrCreateSettings(userId);
  const day = normalizeDay(doc.toObject(), date);
  return { day, summary: computeDaySummary(day, settings) };
}

export function computeStreak(byDate, date, predicate) {
  const todayHit = Boolean(byDate.get(date) && predicate(byDate.get(date)));
  let current = 0;
  let cursor = todayHit ? date : addDays(date, -1);
  while (byDate.get(cursor) && predicate(byDate.get(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let prevDate = null;
  for (const [dStr, entry] of byDate.entries()) {
    if (!predicate(entry)) {
      run = 0;
      prevDate = null;
      continue;
    }
    run = prevDate && addDays(prevDate, 1) === dStr ? run + 1 : 1;
    if (run > longest) longest = run;
    prevDate = dStr;
  }
  return { current, longest };
}

export function computeSalahStreaks(byDate, date) {
  const out = {};
  for (const p of PRAYERS) {
    out[p.key] = computeStreak(byDate, date, (e) =>
      FARZ_PERFORMED.has(e.day.salah[p.key]?.farz),
    );
  }
  return out;
}

export async function getIbadahRangeSummary(
  userId,
  range,
  today = dhakaToday(),
) {
  await connectDB();
  const settings = await getOrCreateSettings(userId);
  const from = range?.from ?? today;
  const to = range?.to ?? today;
  const effectiveTo = to > today && from <= today ? today : to;

  const docs = await IbadahDay.find({
    userId,
    date: { $gte: from, $lte: to },
  }).lean();

  const msPerDay = 86400000;
  const d1 = new Date(`${from}T00:00:00Z`).getTime();
  const d2 = new Date(`${effectiveTo}T00:00:00Z`).getTime();
  const daysCount = Math.max(1, Math.round((d2 - d1) / msPerDay) + 1);

  let farzCompleted = 0;
  let sawmCompleted = 0;
  let dhikrTotal = 0;
  let amalTotal = 0;

  for (const doc of docs) {
    const day = normalizeDay(doc, doc.date);
    const s = computeDaySummary(day, settings);
    farzCompleted += s.farzCompleted;
    if (day.sawm.type !== "none" && day.sawm.status === "completed")
      sawmCompleted += 1;
    dhikrTotal += s.dhikrTotal;
    amalTotal += s.amalCount;
  }

  const farzTarget = daysCount * 5;
  const dhikrTarget = daysCount * (settings.dhikrDailyGoal || 300);
  const amalTarget = daysCount * (settings.amalDailyGoal || 6);

  return {
    from,
    to,
    daysCount,
    salah: {
      completed: farzCompleted,
      target: farzTarget,
      pct: Math.min(100, Math.round((farzCompleted / farzTarget) * 100)),
    },
    sawm: {
      completed: sawmCompleted,
      pct: Math.min(100, Math.round((sawmCompleted / daysCount) * 100)),
    },
    dhikr: {
      total: dhikrTotal,
      target: dhikrTarget,
      pct: Math.min(100, Math.round((dhikrTotal / (dhikrTarget || 1)) * 100)),
    },
    amal: {
      total: amalTotal,
      target: amalTarget,
      pct: Math.min(100, Math.round((amalTotal / (amalTarget || 1)) * 100)),
    },
  };
}

export async function getAnalytics(
  userId,
  { date = dhakaToday(), month } = {},
) {
  await connectDB();
  const targetMonth = month ?? date.slice(0, 7);
  const settings = await getOrCreateSettings(userId);

  // Fetch all docs for this user (bounded to last 365 days + targetMonth for fast streak & monthly analytics)
  const oldestNeeded = addDays(date, -365);
  const monthStartYmd = `${targetMonth}-01`;
  const monthDaysCount = daysInMonth(targetMonth);
  const monthEndYmd = `${targetMonth}-${String(monthDaysCount).padStart(2, "0")}`;
  const minDate = oldestNeeded < monthStartYmd ? oldestNeeded : monthStartYmd;

  const docs = await IbadahDay.find({
    userId,
    date: { $gte: minDate, $lte: date > monthEndYmd ? date : monthEndYmd },
  })
    .sort({ date: 1 })
    .lean();

  const byDate = new Map();
  for (const d of docs) {
    const norm = normalizeDay(d, d.date);
    byDate.set(d.date, {
      day: norm,
      summary: computeDaySummary(norm, settings),
    });
  }

  // 1. Today's summary
  const todayEntry = byDate.get(date) ?? {
    day: normalizeDay(null, date),
    summary: computeDaySummary(normalizeDay(null, date), settings),
  };

  // 2. Overall & prayer-wise Salah streaks
  const overallStreak = computeStreak(
    byDate,
    date,
    (e) => e.summary.hasActivity,
  );
  const currentStreak = overallStreak.current;
  const longestStreak = overallStreak.longest;
  const salahStreaks = computeSalahStreaks(byDate, date);

  // 3. Weekly progress (7 days ending at `date`)
  const weekly = [];
  let weeklyDhikrTotal = 0;
  let weeklyFarzTotal = 0;
  let weeklyAmalTotal = 0;
  let weeklyReadingMinutes = 0;
  for (let i = 6; i >= 0; i--) {
    const dStr = addDays(date, -i);
    const entry = byDate.get(dStr);
    const summary =
      entry?.summary ?? computeDaySummary(normalizeDay(null, dStr), settings);
    weeklyDhikrTotal += summary.dhikrTotal;
    weeklyFarzTotal += summary.farzCompleted;
    weeklyAmalTotal += summary.amalCount;
    weeklyReadingMinutes += summary.readingMinutes ?? 0;
    weekly.push({
      date: dStr,
      label: dStr.slice(5),
      score: summary.score,
      farz: summary.farzCompleted,
      sunnah: summary.sunnahCompleted,
      dhikr: summary.dhikrTotal,
      amal: summary.amalCount,
    });
  }

  // 4. Monthly calendar & stats for `targetMonth`
  const monthlyDays = [];
  let monthScoreSum = 0;
  let monthActiveDays = 0;
  let monthFarzCompleted = 0;
  let monthSunnahCompleted = 0;
  let monthWitrCompleted = 0;
  let monthDhikrTotal = 0;
  let monthAmalTotal = 0;
  let monthReadingMinutes = 0;
  let monthReadingPages = 0;
  const missedPrayers = [];

  const sawmStats = {
    totalCompleted: 0,
    ramadanCompleted: 0,
    qazaCompleted: 0,
    voluntaryCompleted: 0,
    missed: 0,
    excused: 0,
  };

  for (let d = 1; d <= monthDaysCount; d++) {
    const dStr = `${targetMonth}-${String(d).padStart(2, "0")}`;
    const entry = byDate.get(dStr);
    const day = entry?.day ?? normalizeDay(null, dStr);
    const summary = entry?.summary ?? computeDaySummary(day, settings);

    if (summary.hasActivity) monthActiveDays += 1;
    monthScoreSum += summary.score;
    monthFarzCompleted += summary.farzCompleted;
    monthSunnahCompleted += summary.sunnahCompleted;
    if (summary.witrCompleted) monthWitrCompleted += 1;
    monthDhikrTotal += summary.dhikrTotal;
    monthAmalTotal += summary.amalCount;
    monthReadingMinutes += summary.readingMinutes ?? 0;
    monthReadingPages += summary.readingPages ?? 0;

    for (const p of PRAYERS) {
      if (day.salah[p.key].farz === "missed") {
        missedPrayers.push({ date: dStr, prayer: p.key, en: p.en, bn: p.bn });
      }
    }

    if (day.sawm.type !== "none") {
      if (day.sawm.status === "completed") {
        sawmStats.totalCompleted += 1;
        if (day.sawm.type === "ramadan") sawmStats.ramadanCompleted += 1;
        if (day.sawm.type === "qaza") sawmStats.qazaCompleted += 1;
        if (day.sawm.type === "voluntary") sawmStats.voluntaryCompleted += 1;
      } else if (day.sawm.status === "missed") {
        sawmStats.missed += 1;
      } else if (day.sawm.status === "excused") {
        sawmStats.excused += 1;
      }
    }

    monthlyDays.push({
      date: dStr,
      dayNum: d,
      score: summary.score,
      hasActivity: summary.hasActivity,
      farzCompleted: summary.farzCompleted,
      farzMissed: summary.farzMissed,
      sunnahCompleted: summary.sunnahCompleted,
      witrCompleted: summary.witrCompleted,
      sawmType: day.sawm.type,
      sawmStatus: day.sawm.status,
      dhikrTotal: summary.dhikrTotal,
      amalCount: summary.amalCount,
    });
  }

  // All-time (within loaded window) Sawm totals
  let allTimeFastingCompleted = 0;
  for (const [, entry] of byDate.entries()) {
    if (
      entry.day.sawm.type !== "none" &&
      entry.day.sawm.status === "completed"
    ) {
      allTimeFastingCompleted += 1;
    }
  }

  // Elapsed days in targetMonth up to `date` (for realistic percentage denominators)
  const todayMonth = date.slice(0, 7);
  const elapsedDays =
    targetMonth < todayMonth
      ? monthDaysCount
      : targetMonth === todayMonth
        ? Number(date.slice(8, 10))
        : 1;

  const salahConsistencyPct = Math.round(
    (monthFarzCompleted / (elapsedDays * 5)) * 100,
  );
  const sunnahConsistencyPct = Math.round(
    (monthSunnahCompleted / (elapsedDays * TOTAL_SUNNAH_SLOTS)) * 100,
  );
  const amalCompletionPct = Math.min(
    100,
    Math.round(
      (monthAmalTotal / (elapsedDays * (settings.amalDailyGoal || 6))) * 100,
    ),
  );

  // Dhikr breakdown for the month
  const dhikrMap = new Map();
  for (const d of [...DEFAULT_DHIKRS, ...settings.customDhikrs]) {
    dhikrMap.set(d.key, 0);
  }
  for (const mDay of monthlyDays) {
    const entry = byDate.get(mDay.date);
    if (!entry) continue;
    for (const item of entry.day.dhikr.items) {
      dhikrMap.set(item.key, (dhikrMap.get(item.key) ?? 0) + item.count);
    }
  }

  // Available amal list
  const allAmals = [...DEFAULT_AMALS, ...settings.customAmals];

  return {
    date,
    month: targetMonth,
    prevMonth: shiftMonth(targetMonth, -1),
    nextMonth: shiftMonth(targetMonth, 1),
    today: todayEntry.summary,
    streaks: {
      current: currentStreak,
      longest: longestStreak,
    },
    salahStreaks,
    weekly: {
      days: weekly,
      avgScore: Math.round(weekly.reduce((s, x) => s + x.score, 0) / 7),
      farzTotal: weeklyFarzTotal,
      dhikrTotal: weeklyDhikrTotal,
      amalTotal: weeklyAmalTotal,
      readingMinutes: weeklyReadingMinutes,
    },
    monthly: {
      days: monthlyDays,
      activeDays: monthActiveDays,
      avgScore: Math.round(monthScoreSum / elapsedDays),
      farzCompleted: monthFarzCompleted,
      sunnahCompleted: monthSunnahCompleted,
      witrCompleted: monthWitrCompleted,
      salahConsistencyPct: Math.min(100, salahConsistencyPct),
      sunnahConsistencyPct: Math.min(100, sunnahConsistencyPct),
      missedPrayers: missedPrayers.reverse().slice(0, 15),
      sawm: { ...sawmStats, allTimeCompleted: allTimeFastingCompleted },
      dhikrTotal: monthDhikrTotal,
      dhikrBreakdown: Object.fromEntries(dhikrMap.entries()),
      amalTotal: monthAmalTotal,
      amalCompletionPct,
      totalAmalsCount: allAmals.length,
      readingMinutes: monthReadingMinutes,
      readingPages: monthReadingPages,
    },
  };
}
