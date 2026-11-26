import mongoose from "mongoose";

const ibadahBookSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    author: { type: String, default: "", trim: true },
    category: {
      type: String,
      enum: ["quran", "hadith", "tafseer", "islamic_book"],
      default: "islamic_book",
    },
    totalPages: { type: Number, required: true, min: 1 },
    readPages: { type: Number, default: 0, min: 0 },
    purchaseAmount: { type: Number, default: 0, min: 0 },
    readCount: { type: Number, default: 0, min: 0 },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ibadahBookSchema.index({ userId: 1, createdAt: -1 });

if (
  mongoose.models.IbadahBook &&
  (!mongoose.models.IbadahBook.schema.path("author") ||
    !mongoose.models.IbadahBook.schema.path("purchaseAmount") ||
    !mongoose.models.IbadahBook.schema.path("readCount"))
) {
  delete mongoose.models.IbadahBook;
}

export default mongoose.models.IbadahBook || mongoose.model("IbadahBook", ibadahBookSchema);
