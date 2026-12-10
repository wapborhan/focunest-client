import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth } from "./firebase-admin";
import { getUserAccess } from "./services/users";
export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

/** Verifies the cookie server-side, including revocation. Memoized per request, so the layout and the page share one check. */
export const getSessionUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const d = await adminAuth().verifySessionCookie(token, true);
    const access = await getUserAccess(d.uid, d.email);
    return {
      uid: d.uid,
      email: d.email,
      name: d.name,
      picture: d.picture,
      role: access.role,
      approved: access.approved,
    };
  } catch { return null; }
});
/** For pages/layouts: redirects to /login. */
export async function requirePageUser() {
  const u = await getSessionUser();
  if (!u) redirect("/login");
  if (!u.approved) redirect("/login?pending=1");
  return u;
}
/** For admin-only pages: redirects non-admins to /dashboard. */
export async function requireAdminPageUser() {
  const u = await requirePageUser();
  if (u.role !== "admin") redirect("/dashboard");
  return u;
}
/** For route handlers: throws a Response the handler wrapper returns as 401/403. */
export async function requireUser() {
  const u = await getSessionUser();
  if (!u) throw Response.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  if (!u.approved) throw Response.json({ error: { code: "approval_required", message: "Must need admin approval" } }, { status: 403 });
  return u;
}
/** For admin-only route handlers. */
export async function requireAdminUser() {
  const u = await requireUser();
  if (u.role !== "admin") throw Response.json({ error: { code: "forbidden", message: "Admin access only" } }, { status: 403 });
  return u;
}
