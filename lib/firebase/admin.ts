import "server-only";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { resolveContentSource } from "../env";
import { initAdminApp } from "./credentials";

/**
 * Firebase Admin SDK — server only. All content reads (and, later, CMS
 * writes) go through here, so Firestore security rules can deny every
 * direct client request.
 *
 * Throws EnvConfigError on a partial/invalid config, or on missing config in
 * production (unless ALLOW_SEED_CONTENT=true for a local preview build).
 */
export const contentSource = resolveContentSource({
  production: process.env.NODE_ENV === "production",
});

export const isFirebaseConfigured = contentSource === "firestore";

if (!isFirebaseConfigured) {
  console.warn(
    "[content] Firebase is not configured — serving dummy seed content from lib/seed.ts. See docs/FIREBASE_SETUP.md.",
  );
}

export const adminDb = () => getFirestore(initAdminApp());
export const adminAuth = () => getAuth(initAdminApp());
