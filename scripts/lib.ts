/**
 * Shared setup for CLI scripts (run with `tsx`, outside Next.js).
 * Loads .env.local then .env — the same files Next.js reads — using Node's
 * built-in loader (no dotenv dependency). Existing env vars win.
 */
import { statSync } from "node:fs";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { hasFirebaseConfig } from "../lib/env";
import { initAdminApp } from "../lib/firebase/credentials";

export function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

for (const file of [".env.local", ".env"]) {
  const stats = statSync(file, { throwIfNoEntry: false });
  if (!stats) continue;
  if (!stats.isFile()) {
    // e.g. created with `mkdir .env` by mistake — Node would throw a cryptic error.
    fail(
      `"${file}" is a ${stats.isDirectory() ? "folder" : "special file"}, not a text file. ` +
        `Remove it (for an empty folder: rmdir ${file}) and create the file with: cp .env.example .env.local`,
    );
  }
  try {
    process.loadEnvFile(file);
  } catch (error) {
    fail(`Could not read "${file}": ${error instanceof Error ? error.message : String(error)}`);
  }
}

export function requireFirebase() {
  if (!hasFirebaseConfig()) {
    fail(
      "Firebase is not configured. Fill in the Firebase variables in .env.local first (see .env.example and docs/FIREBASE_SETUP.md).",
    );
  }
}

let db: Firestore | undefined;

export function scriptDb(): Firestore {
  requireFirebase();
  if (!db) {
    db = getFirestore(initAdminApp());
    // Optional fields in the seed data are `undefined`; Firestore rejects
    // those unless told to skip them.
    db.settings({ ignoreUndefinedProperties: true });
  }
  return db;
}

export function scriptAuth() {
  requireFirebase();
  return getAuth(initAdminApp());
}

export const args = process.argv.slice(2);
export const hasFlag = (flag: string) => args.includes(flag);
