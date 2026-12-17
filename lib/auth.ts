import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { checkAdmin, type AdminUser } from "./admin-rule";
import { adminAuth, isFirebaseConfigured } from "./firebase/admin";

export { checkAdmin, type AdminUser } from "./admin-rule";

/**
 * Admin session — Firebase Auth session cookies.
 *
 * Flow (login page arrives in Phase 4): sign in with the Firebase client SDK,
 * post the ID token to /api/session, which verifies it, checks the admin
 * rule below, and sets an httpOnly session cookie. Every admin page and
 * Server Action re-verifies that cookie with Firebase.
 *
 * Admin rule (lib/admin-rule.ts): UID listed in ADMIN_UIDS + verified email.
 */

// `__session` is the only cookie name Firebase Hosting forwards; harmless on Vercel.
export const SESSION_COOKIE = "__session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5; // 5 days

export async function getAdminUser(): Promise<AdminUser | null> {
  if (!isFirebaseConfigured) return null;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;
  // Verification (and everything an admin page loads after it) must happen
  // for a real request only — never inside a prefetched App Shell, where
  // session data can be available but time and network reads are not.
  await connection();
  try {
    // checkRevoked: sign-out and disabled accounts take effect immediately.
    const decoded = await adminAuth().verifySessionCookie(cookie, true);
    const result = checkAdmin(decoded);
    return result.ok ? result.user : null;
  } catch {
    return null;
  }
}

/** For pages: redirect to login when there's no valid admin session. */
export async function requireAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** For Server Actions and Route Handlers: throw instead of redirecting. */
export async function assertAdmin(): Promise<AdminUser> {
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is not configured — see .env.example.");
  }
  const user = await getAdminUser();
  if (!user) throw new Error("Not authorized. Please sign in again.");
  return user;
}
