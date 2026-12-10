"use client";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
const auth = () => getAuth(getApps().length ? getApp() : initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}));
/** Google is the only provider. Exchanges the ID token for an HTTP-only session cookie. */
export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth(), new GoogleAuthProvider());
  const idToken = await cred.user.getIdToken();
  const res = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    await signOut(auth()).catch(() => {});
    const err = new Error(data?.error?.message || "Could not start a session");
    err.code = data?.error?.code;
    throw err;
  }
}
export async function signOutEverywhere() {
  await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  await signOut(auth()).catch(() => {});
}
