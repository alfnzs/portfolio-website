import { cookies } from "next/headers";
import { adminAuth, isFirebaseConfigured } from "@/lib/firebase/admin";
import { checkAdmin, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/auth";

/** Exchange a fresh Firebase ID token for an httpOnly session cookie. */
export async function POST(request: Request) {
  if (!isFirebaseConfigured) {
    return Response.json({ error: "Firebase is not configured." }, { status: 503 });
  }

  const { idToken } = (await request.json().catch(() => ({}))) as { idToken?: string };
  if (!idToken) return Response.json({ error: "Missing token." }, { status: 400 });

  try {
    const decoded = await adminAuth().verifyIdToken(idToken, true);

    // Only accept tokens from a sign-in that just happened.
    const signedInSecondsAgo = Date.now() / 1000 - decoded.auth_time;
    if (signedInSecondsAgo > 5 * 60) {
      return Response.json({ error: "Please sign in again." }, { status: 401 });
    }
    const admin = checkAdmin(decoded);
    if (!admin.ok) {
      const error =
        admin.reason === "email-not-verified"
          ? "Verify this account's email address first (see docs/FIREBASE_SETUP.md)."
          : "This account is not an administrator.";
      return Response.json({ error }, { status: 403 });
    }

    const sessionCookie = await adminAuth().createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    (await cookies()).set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Sign-in could not be verified." }, { status: 401 });
  }
}

/** Sign out: clear the cookie and revoke the user's refresh tokens. */
export async function DELETE() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  store.delete(SESSION_COOKIE);

  if (token && isFirebaseConfigured) {
    try {
      const decoded = await adminAuth().verifySessionCookie(token);
      await adminAuth().revokeRefreshTokens(decoded.sub);
    } catch {
      // Cookie was already invalid — nothing to revoke.
    }
  }
  return Response.json({ ok: true });
}
