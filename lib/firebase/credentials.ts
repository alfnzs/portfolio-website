import { cert, getApps, initializeApp, type App } from "firebase-admin/app";

/**
 * Firebase Admin initialisation shared by the Next.js server (lib/firebase/admin.ts)
 * and the CLI scripts in scripts/. Kept free of "server-only" so plain Node
 * scripts can import it.
 *
 * Only Firestore and Authentication are used — both work on the free Spark
 * plan. Cloud Storage is intentionally not configured (it requires Blaze).
 */
export function initAdminApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // .env files and Vercel store the key with literal "\n" — restore real newlines.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (see .env.example).",
    );
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}
