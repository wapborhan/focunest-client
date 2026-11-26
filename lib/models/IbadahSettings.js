import mongoose from "mongoose";

const customDhikrSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    en: { type: String, required: true },
    bn: { type: String, default: "" },
    defaultTarget: { type: Number, default: 33, min: 1, max: 100000 },
  },
  { _id: false }
);

const customAmalSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    en: { type: String, required: true },
    bn: { type: String, default: "" },
  },
  { _id: false }
);

const ibadahSettingsSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    language: { type: String, enum: ["en", "bn"], default: "en" },
    prayerCity: { type: String, default: "dhaka" },
    prayerSchool: { type: Number, enum: [0, 1], default: 1 },
    dhikrDailyGoal: { type: Number, default: 300, min: 1, max: 100000 },
    dhikrTargets: { type: Map, of: Number, default: {} },
    customDhikrs: { type: [customDhikrSchema], default: [] },
    amalDailyGoal: { type: Number, default: 6, min: 1, max: 50 },
    readingDailyGoalMinutes: { type: Number, default: 20, min: 1, max: 600 },
    customAmals: { type: [customAmalSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.IbadahSettings || mongoose.model("IbadahSettings", ibadahSettingsSchema);
