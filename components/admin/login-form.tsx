"use client";

import {
  getAuth,
  inMemoryPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getClientApp, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { btn, input } from "@/lib/ui";

/**
 * Email/password sign-in. The Firebase session is kept in memory only: it's
 * used once to get an ID token, which /api/session exchanges for an httpOnly
 * cookie. Nothing auth-related is stored in the browser.
 */
const MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes, or reset your password.",
  "auth/network-request-failed": "Couldn't reach Firebase. Check your connection.",
};

const messageFor = (error: unknown) =>
  MESSAGES[(error as { code?: string })?.code ?? ""] ?? "Sign-in failed. Please try again.";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!isFirebaseClientConfigured) {
    return (
      <p role="alert" className="mt-8 rounded-[var(--radius-md)] border border-danger/40 p-4 text-sm text-danger">
        Firebase isn&apos;t configured. Add the NEXT_PUBLIC_FIREBASE_* variables (see docs/FIREBASE_SETUP.md).
      </p>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const auth = getAuth(getClientApp());
    try {
      await setPersistence(auth, inMemoryPersistence);
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
      const idToken = await user.getIdToken();
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      await signOut(auth); // the server session is all we need
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw Object.assign(new Error(body.error ?? "Sign-in failed."), { serverMessage: true });
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError((err as { serverMessage?: boolean }).serverMessage ? (err as Error).message : messageFor(err));
      setBusy(false);
    }
  }

  async function onReset() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Enter your email address first, then choose “Forgot password”.");
      return;
    }
    try {
      await sendPasswordResetEmail(getAuth(getClientApp()), email.trim());
    } catch {
      // Same message either way, so the form doesn't reveal which emails exist.
    }
    setNotice("If that address has an account, a reset link is on its way.");
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-muted">
          {notice}
        </p>
      )}

      <button type="submit" disabled={busy || !email || !password} className={`${btn.primary} w-full`}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <button type="button" onClick={onReset} className="min-h-6 text-sm text-muted underline underline-offset-4 hover:text-fg">
        Forgot password
      </button>
    </form>
  );
}
