import { z } from "zod";

export const ymdSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date (YYYY-MM-DD)");
export const ymSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Invalid month (YYYY-MM)");

export const dayQuerySchema = z.object({
  date: ymdSchema.optional(),
});

export const analyticsQuerySchema = z.object({
  date: ymdSchema.optional(),
  month: ymSchema.optional(),
});

export const prayerKeySchema = z.enum(["fajr", "dhuhr", "asr", "maghrib", "isha"]);

export const updateSalahSchema = z.object({
  date: ymdSchema,
  prayer: prayerKeySchema.optional(),
  farz: z.enum(["none", "jamaat", "awwal", "late", "completed", "missed"]).optional(),
  farzTime: z.string().max(20).optional(),
  sunnahKey: z.string().max(30).optional(),
  sunnahValue: z.union([z.boolean(), z.enum(["none", "completed", "missed"])]).optional(),
  witr: z
    .object({
      completed: z.boolean(),
      rakats: z.number().int().min(1).max(11).optional(),
    })
    .optional(),
});

export const updateSawmSchema = z.object({
  date: ymdSchema,
  type: z.enum(["none", "ramadan", "qaza", "voluntary"]),
  status: z.enum(["none", "completed", "missed", "excused"]),
  sahri: z.boolean().default(false),
  iftar: z.boolean().default(false),
  voluntaryTag: z.string().max(40).default(""),
  note: z.string().max(200).default(""),
});

export const updateDhikrSchema = z.object({
  date: ymdSchema,
  key: z.string().min(1).max(60),
  action: z.enum(["increment", "set", "reset", "target"]),
  delta: z.number().int().min(1).max(10000).optional(),
  count: z.number().int().min(0).max(1000000).optional(),
  target: z.number().int().min(1).max(100000).optional(),
});

export const updateAmalSchema = z.object({
  date: ymdSchema,
  key: z.string().min(1).max(60),
  completed: z.boolean(),
});

export const addReadingSchema = z.object({
  date: ymdSchema,
  category: z.enum(["quran", "hadith", "tafseer", "islamic_book"]),
  source: z.string().trim().min(1, "Enter a source").max(120),
  bookId: z.string().max(60).optional(),
  pages: z.number().int().min(0).max(5000).default(0),
  minutes: z.number().int().min(0).max(1440).default(0),
  note: z.string().trim().max(300).default(""),
});

export const createBookSchema = z.object({
  title: z.string().trim().min(1, "Enter book name").max(120),
  author: z.string().trim().max(120).default(""),
  category: z.enum(["quran", "hadith", "tafseer", "islamic_book"]),
  totalPages: z.number().int().min(1).max(20000),
  readPages: z.number().int().min(0).max(20000).default(0),
  purchaseAmount: z.number().min(0).max(1000000).default(0),
});

export const updateBookSchema = z.object({
  id: z.string().min(1).max(60),
  action: z.enum(["read_again"]).optional(),
  readPages: z.number().int().min(0).max(20000).optional(),
  totalPages: z.number().int().min(1).max(20000).optional(),
  title: z.string().trim().min(1).max(120).optional(),
  author: z.string().trim().max(120).optional(),
  category: z.enum(["quran", "hadith", "tafseer", "islamic_book"]).optional(),
  purchaseAmount: z.number().min(0).max(1000000).optional(),
});

export const deleteReadingSchema = z.object({
  date: ymdSchema,
  id: z.string().min(1).max(60),
});

export const updateSettingsSchema = z.object({
  language: z.enum(["en", "bn"]).optional(),
  prayerCity: z.string().min(1).max(40).optional(),
  prayerSchool: z.union([z.literal(0), z.literal(1)]).optional(),
  dhikrDailyGoal: z.number().int().min(1).max(100000).optional(),
  amalDailyGoal: z.number().int().min(1).max(50).optional(),
  readingDailyGoalMinutes: z.number().int().min(1).max(600).optional(),
  addCustomDhikr: z
    .object({
      en: z.string().trim().min(1).max(80),
      bn: z.string().trim().max(80).default(""),
      defaultTarget: z.number().int().min(1).max(100000).default(33),
    })
    .optional(),
  removeCustomDhikrKey: z.string().min(1).max(60).optional(),
  addCustomAmal: z
    .object({
      en: z.string().trim().min(1).max(80),
      bn: z.string().trim().max(80).default(""),
    })
    .optional(),
  removeCustomAmalKey: z.string().min(1).max(60).optional(),
});
