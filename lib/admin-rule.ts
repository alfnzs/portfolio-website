import type { DecodedIdToken } from "firebase-admin/auth";

/**
 * The admin rule, kept free of Next.js imports so it can be unit-tested:
 * the account's UID is listed in ADMIN_UIDS AND its email is verified.
 * Checking the UID (not just the email) means a look-alike account created
 * with the same address can never be admin.
 */

export type AdminUser = { uid: string; email: string };

export type AdminCheck =
  | { ok: true; user: AdminUser }
  | { ok: false; reason: "not-admin" | "email-not-verified" };

function adminUids(): string[] {
  return (process.env.ADMIN_UIDS ?? "")
    .split(",")
    .map((uid) => uid.trim())
    .filter(Boolean);
}

/** Apply the admin rule to a verified Firebase token. */
export function checkAdmin(token: Pick<DecodedIdToken, "uid" | "email" | "email_verified">): AdminCheck {
  if (!adminUids().includes(token.uid)) return { ok: false, reason: "not-admin" };
  if (token.email_verified !== true || !token.email) return { ok: false, reason: "email-not-verified" };
  return { ok: true, user: { uid: token.uid, email: token.email } };
}
