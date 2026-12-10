import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, default: "", trim: true },
    picture: { type: String, default: "" },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    approved: { type: Boolean, default: false },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 });
userSchema.index({ approved: 1, createdAt: -1 });

export default mongoose.models.User || mongoose.model("User", userSchema);
