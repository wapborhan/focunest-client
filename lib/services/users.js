import "server-only";
import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import User from "@/lib/models/User";

export function isAdminEmail(email) {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!adminEmail || !email) return false;
  return email.trim().toLowerCase() === adminEmail;
}

function normalizeUser(doc) {
  return {
    uid: doc.uid,
    email: doc.email,
    name: doc.name || "",
    picture: doc.picture || "",
    role: doc.role === "admin" ? "admin" : "user",
    approved: Boolean(doc.approved),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    lastLoginAt: doc.lastLoginAt ? new Date(doc.lastLoginAt).toISOString() : null,
  };
}

export async function syncUserOnLogin({ uid, email, name = "", picture = "" }) {
  await connectDB();
  const admin = isAdminEmail(email);
  const normalizedEmail = (email || "").trim().toLowerCase();

  const update = {
    $set: {
      email: normalizedEmail,
      name: name || "",
      picture: picture || "",
      lastLoginAt: new Date(),
      ...(admin ? { role: "admin", approved: true } : {}),
    },
    $setOnInsert: {
      uid,
      ...(admin ? {} : { role: "user", approved: false }),
    },
  };

  const doc = await User.findOneAndUpdate({ uid }, update, {
    upsert: true,
    new: true,
  }).lean();

  return normalizeUser(doc);
}

export async function getUserAccess(uid, email) {
  if (isAdminEmail(email)) {
    return { role: "admin", approved: true };
  }
  await connectDB();
  const doc = await User.findOne({ uid }).select("role approved").lean();
  if (!doc) return { role: "user", approved: false };
  return {
    role: doc.role === "admin" ? "admin" : "user",
    approved: Boolean(doc.approved),
  };
}

export async function listUsers() {
  await connectDB();
  const docs = await User.find({}).sort({ approved: 1, createdAt: -1 }).lean();
  return docs.map(normalizeUser);
}

export async function updateUserAccess(uid, { approved, role }) {
  await connectDB();
  const doc = await User.findOne({ uid }).lean();
  if (!doc) throw new ApiError(404, "not_found", "User not found");

  if (isAdminEmail(doc.email)) {
    throw new ApiError(400, "protected", "Primary admin account cannot be modified");
  }

  const next = {};
  if (approved !== undefined) {
    next.approved = Boolean(approved);
    if (approved && !role && doc.role !== "admin") {
      next.role = "user";
    }
  }
  if (role !== undefined) {
    next.role = role === "admin" ? "admin" : "user";
  }

  const updated = await User.findOneAndUpdate(
    { uid },
    { $set: next },
    { new: true }
  ).lean();

  return normalizeUser(updated);
}
