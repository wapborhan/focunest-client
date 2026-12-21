"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { completeRedirectSignIn, signInWithGoogle, signOutEverywhere } from "@/lib/firebase-client";

const G = () => (<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>);

const APPROVAL_MSG = "Your account is pending. Must need admin approval to access the site.";

export default function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const showAuthError = (err) => {
    if (err?.code === "approval_required") {
      toast.error(err.message || APPROVAL_MSG, { duration: 10000 });
    } else if (err?.code === "auth/unauthorized-domain") {
      toast.error("This domain is not authorized in Firebase Auth. Add your Vercel domain in Firebase Console.", { duration: 10000 });
    } else if (err?.code === "auth/popup-closed-by-user") {
      toast.error("Sign-in popup was closed before completing.");
    } else {
      toast.error(err?.message || "Sign-in failed. Check your connection and try again.");
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("pending") === "1") {
      signOutEverywhere();
      toast.error(APPROVAL_MSG, { duration: 10000 });
      router.replace("/login");
      return;
    }

    let active = true;
    completeRedirectSignIn()
      .then((signedIn) => {
        if (active && signedIn) {
          router.replace("/dashboard");
          router.refresh();
        }
      })
      .catch((err) => {
        if (active) showAuthError(err);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function go() {
    setBusy(true);
    try {
      const res = await signInWithGoogle();
      if (!res?.redirected) {
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (err) {
      showAuthError(err);
      setBusy(false);
    }
  }

  return (
    <button onClick={go} disabled={busy} className="btn btn-ghost w-full !py-3 text-base shadow-sm hover:shadow-md">
      <G />
      {busy ? "Signing in…" : "Continue with Google"}
    </button>
  );
}
