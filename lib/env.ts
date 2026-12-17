/**
 * Environment configuration checks.
 *
 * Plain module (no "server-only") so next.config.ts can import it and fail a
 * production build early with a readable message.
 *
 * Rules:
 *  - No Firebase vars at all   → dummy seed content (allowed in `next dev`;
 *                                in a production build only with
 *                                ALLOW_SEED_CONTENT=true, and never on a
 *                                Vercel production deployment).
 *  - Some but not all vars     → always an error (almost certainly a typo).
 *  - All vars                  → Firestore content.
 */

/** Server-side Firebase Admin credentials (service account). */
export const FIREBASE_SERVER_VARS = [
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
] as const;

/** Browser Firebase config, used by the admin login page. */
export const FIREBASE_CLIENT_VARS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
] as const;

/** Everything else a production deployment needs. */
export const PRODUCTION_ONLY_VARS = ["ADMIN_UIDS", "REVALIDATE_SECRET"] as const;

const ALL_FIREBASE_VARS = [...FIREBASE_SERVER_VARS, ...FIREBASE_CLIENT_VARS];

const isSet = (name: string) => Boolean(process.env[name]?.trim());

export type ContentSource = "firestore" | "seed";

export class EnvConfigError extends Error {
  constructor(problems: string[]) {
    super(
      [
        "Invalid environment configuration:",
        ...problems.map((p) => `  • ${p}`),
        "See .env.example and docs/FIREBASE_SETUP.md.",
      ].join("\n"),
    );
    this.name = "EnvConfigError";
  }
}

/** Problems that make the Firebase config unusable, in any environment. */
function firebaseProblems(): string[] {
  const missing = ALL_FIREBASE_VARS.filter((v) => !isSet(v));
  // Nothing set: that's "seed mode", not a misconfiguration.
  if (missing.length === ALL_FIREBASE_VARS.length) return [];

  const problems = missing.map((v) => `${v} is missing (other Firebase variables are set).`);

  const key = process.env.FIREBASE_PRIVATE_KEY ?? "";
  if (key && !key.includes("BEGIN PRIVATE KEY")) {
    problems.push(
      'FIREBASE_PRIVATE_KEY does not look like a private key. Copy the whole "private_key" value from the service-account JSON, including the BEGIN/END lines, wrapped in double quotes.',
    );
  }

  const serverId = process.env.FIREBASE_PROJECT_ID;
  const clientId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (serverId && clientId && serverId !== clientId) {
    problems.push(
      `FIREBASE_PROJECT_ID ("${serverId}") and NEXT_PUBLIC_FIREBASE_PROJECT_ID ("${clientId}") point to different projects.`,
    );
  }
  return problems;
}

export function hasFirebaseConfig(): boolean {
  return ALL_FIREBASE_VARS.every(isSet) && firebaseProblems().length === 0;
}

/**
 * Validate env for the current phase and decide where content comes from.
 * Throws EnvConfigError with every problem listed at once.
 */
export function resolveContentSource({ production }: { production: boolean }): ContentSource {
  const problems = firebaseProblems();
  if (problems.length) throw new EnvConfigError(problems);

  if (hasFirebaseConfig()) {
    if (production) {
      const prodProblems = PRODUCTION_ONLY_VARS.filter((v) => !isSet(v)).map(
        (v) => `${v} is required in production.`,
      );
      const secret = process.env.REVALIDATE_SECRET ?? "";
      if (secret && secret.length < 32) {
        prodProblems.push("REVALIDATE_SECRET must be at least 32 characters (generate one with: openssl rand -hex 32).");
      }
      if (prodProblems.length) throw new EnvConfigError(prodProblems);
    }
    return "firestore";
  }

  // No Firebase config at all.
  if (!production) return "seed";

  if (process.env.VERCEL_ENV === "production") {
    throw new EnvConfigError([
      "Firebase is not configured. A Vercel production deployment cannot use dummy seed content.",
      `Set ${ALL_FIREBASE_VARS.join(", ")}, ${PRODUCTION_ONLY_VARS.join(", ")} in Vercel → Settings → Environment Variables.`,
    ]);
  }
  if (process.env.ALLOW_SEED_CONTENT === "true") return "seed";

  throw new EnvConfigError([
    "Firebase is not configured, so this production build would only contain dummy content.",
    "Fill in .env.local (see .env.example), or set ALLOW_SEED_CONTENT=true to build a local preview with dummy content.",
  ]);
}
