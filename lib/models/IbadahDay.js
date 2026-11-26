import mongoose from "mongoose";

const prayerEntrySchema = new mongoose.Schema(
  {
    farz: { type: String, enum: ["none", "jamaat", "awwal", "late", "completed", "missed"], default: "none" },
    farzTime: { type: String, default: "" },
    sunnah: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const dhikrItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    count: { type: Number, default: 0, min: 0 },
    target: { type: Number, default: 33, min: 1 },
  },
  { _id: false }
);

const ibadahDaySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    salah: {
      fajr: { type: prayerEntrySchema, default: () => ({}) },
      dhuhr: { type: prayerEntrySchema, default: () => ({}) },
      asr: { type: prayerEntrySchema, default: () => ({}) },
      maghrib: { type: prayerEntrySchema, default: () => ({}) },
      isha: { type: prayerEntrySchema, default: () => ({}) },
      witr: {
        completed: { type: Boolean, default: false },
        rakats: { type: Number, default: 3, min: 1, max: 11 },
      },
    },
    sawm: {
      type: { type: String, enum: ["none", "ramadan", "qaza", "voluntary"], default: "none" },
      status: { type: String, enum: ["none", "completed", "missed", "excused"], default: "none" },
      sahri: { type: Boolean, default: false },
      iftar: { type: Boolean, default: false },
      voluntaryTag: { type: String, default: "" },
      note: { type: String, default: "" },
    },
    dhikr: {
      items: { type: [dhikrItemSchema], default: [] },
      totalCount: { type: Number, default: 0, min: 0 },
    },
    amal: {
      completedKeys: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

ibadahDaySchema.index({ userId: 1, date: 1 }, { unique: true });
ibadahDaySchema.index({ userId: 1, date: -1 });

export default mongoose.models.IbadahDay || mongoose.model("IbadahDay", ibadahDaySchema);
