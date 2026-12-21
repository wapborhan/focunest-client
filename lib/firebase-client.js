"use client";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";

const auth = () =>
  getAuth(
    getApps().length
      ? getApp()
      : initializeApp({
          apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
          authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        })
  );

async function exchangeIdToken(user) {
  const idToken = await user.getIdToken();
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    await signOut(auth()).catch(() => {});
    const err = new Error(data?.error?.message || "Could not start a session");
    err.code = data?.error?.code;
    throw err;
  }
}

/** Google is the only provider. Falls back to redirect when popups are blocked. */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth(), provider);
    await exchangeIdToken(cred.user);
    return { redirected: false };
  } catch (err) {
    if (
      err?.code === "auth/popup-blocked" ||
      err?.code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth(), provider);
      return { redirected: true };
    }
    throw err;
  }
}

export async function completeRedirectSignIn() {
  const cred = await getRedirectResult(auth());
  if (!cred?.user) return false;
  await exchangeIdToken(cred.user);
  return true;
}

export async function signOutEverywhere() {
  await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  await signOut(auth()).catch(() => {});
}
