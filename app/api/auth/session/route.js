import { NextResponse } from "next/server";
import { z } from "zod";
import { adminAuth } from "@/lib/firebase-admin";
import { SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/auth";
import { syncUserOnLogin } from "@/lib/services/users";
const body = z.object({ idToken: z.string().min(20) });
export async function POST(req) {
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success)
        return NextResponse.json({ error: { code: "invalid_input", message: "idToken required" } }, { status: 400 });
    let decoded;
    try {
        decoded = await adminAuth().verifyIdToken(parsed.data.idToken, true);
    }
    catch {
        return NextResponse.json({ error: { code: "unauthorized", message: "Invalid token" } }, { status: 401 });
    }
    if (decoded.firebase.sign_in_provider !== "google.com")
        return NextResponse.json({ error: { code: "forbidden", message: "Google sign-in only" } }, { status: 403 });
    if (Date.now() / 1000 - decoded.auth_time > 300)
        return NextResponse.json({ error: { code: "stale", message: "Sign in again" } }, { status: 401 });
    try {
        const userDoc = await syncUserOnLogin({
            uid: decoded.uid,
            email: decoded.email || "",
            name: decoded.name || "",
            picture: decoded.picture || "",
        });
        if (!userDoc.approved) {
            const res = NextResponse.json(
                { error: { code: "approval_required", message: "Must need admin approval to access this site." } },
                { status: 403 }
            );
            res.cookies.delete(SESSION_COOKIE);
            return res;
        }
        const cookie = await adminAuth().createSessionCookie(parsed.data.idToken, { expiresIn: SESSION_MAX_AGE_MS });
        const res = NextResponse.json({ ok: true, role: userDoc.role });
        res.cookies.set(SESSION_COOKIE, cookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE_MS / 1000 });
        return res;
    }
    catch (e) {
        console.error("[auth/session]", e);
        const rawMsg = e?.message || "";
        const safeHint = rawMsg.includes("is not set")
            ? rawMsg
            : e?.name === "MongooseServerSelectionError"
                ? "Database unreachable. On Vercel, ensure MongoDB Atlas Network Access allows 0.0.0.0/0."
                : "Could not complete sign-in. Check database connection.";
        return NextResponse.json({ error: { code: "server_error", message: safeHint } }, { status: 500 });
    }
}
export async function DELETE(req) {
    const res = NextResponse.json({ ok: true });
    const token = req.headers.get("cookie")?.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))?.[1];
    if (token) {
        try {
            const d = await adminAuth().verifySessionCookie(token);
            await adminAuth().revokeRefreshTokens(d.uid);
        }
        catch { }
    }
    res.cookies.delete(SESSION_COOKIE);
    return res;
}
