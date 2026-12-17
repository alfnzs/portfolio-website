/**
 * Check (and help finish) the admin account setup.
 *
 *   npm run admin:check                    # checks every UID in ADMIN_UIDS
 *   npm run admin:check -- you@example.com # checks one account by email
 *
 * Prints the account's UID (to put in ADMIN_UIDS), whether its email is
 * verified, and — if it isn't — a one-time verification link to open in
 * your browser. Uses Firebase Authentication only (free on Spark).
 */
import type { UserRecord } from "firebase-admin/auth";
import { args, fail, scriptAuth } from "./lib";

const auth = scriptAuth();
const adminUids = (process.env.ADMIN_UIDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

async function report(user: UserRecord): Promise<boolean> {
  const listed = adminUids.includes(user.uid);

  console.log(`\nAccount:        ${user.email ?? "(no email)"}`);
  console.log(`UID:            ${user.uid}`);
  console.log(`Email verified: ${user.emailVerified ? "yes" : "no"}`);
  console.log(`In ADMIN_UIDS:  ${listed ? "yes" : "no"}`);
  console.log(`Disabled:       ${user.disabled ? "YES — re-enable it in the Console" : "no"}\n`);

  if (!listed) {
    console.log(`→ Add this line to .env.local (and to Vercel later):\n   ADMIN_UIDS=${user.uid}\n`);
  }
  if (!user.email) {
    console.log("→ This account has no email address. Admins sign in with email + password.\n");
    return false;
  }
  if (!user.emailVerified) {
    const link = await auth.generateEmailVerificationLink(user.email);
    console.log("→ Open this link in your browser to verify the email address (valid for a short time):");
    console.log(`   ${link}\n`);
    console.log("  Then run this command again to confirm it says “Email verified: yes”.\n");
  }
  const ok = listed && user.emailVerified && !user.disabled;
  if (ok) console.log("✓ This account meets the admin rule (UID listed + verified email).\n");
  return ok;
}

async function main() {
  const email = args.find((a) => !a.startsWith("--"));

  if (email) {
    const user = await auth.getUserByEmail(email).catch(() =>
      fail(`No account with email ${email}. Create it in Firebase Console → Authentication → Users → Add user.`),
    );
    await report(user);
    return;
  }

  if (adminUids.length === 0) {
    fail("ADMIN_UIDS is empty. Pass the admin account's email to look up its UID: npm run admin:check -- you@example.com");
  }

  let allOk = true;
  for (const uid of adminUids) {
    const user = await auth.getUser(uid).catch(() => null);
    if (!user) {
      console.log(`\n✖ ADMIN_UIDS contains "${uid}", but no Firebase account has that UID. Check for typos.\n`);
      allOk = false;
      continue;
    }
    allOk = (await report(user)) && allOk;
  }
  if (!allOk) process.exitCode = 1;
}

main().catch((error) => fail(String(error)));
