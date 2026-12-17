/**
 * Validate what's in Firestore right now, without touching the website.
 *
 *   npm run content:check
 *
 * Runs every document through the same rules the website uses
 * (lib/validate.ts) and lists anything that was fixed up, defaulted or
 * skipped — handy after editing in the Firebase Console.
 */
import { fail, scriptDb } from "./lib";
import { seedProfile } from "../lib/seed";
import { toPlain } from "../lib/plain";
import {
  dedupeSlugs,
  normalizeCertification,
  normalizeExperience,
  normalizeProfile,
  normalizeProject,
  normalizeSkillGroup,
  type Warn,
} from "../lib/validate";
import type { Project } from "../lib/types";

async function main() {
  const db = scriptDb();
  const problems: string[] = [];
  const warn: Warn = (m) => problems.push(m);

  const profile = await db.doc("settings/profile").get();
  if (!profile.exists) problems.push("settings/profile does not exist (run `npm run seed`).");
  normalizeProfile(profile.exists ? toPlain(profile.data()) : {}, seedProfile, warn);

  const counts: Record<string, number> = {};
  const collections = {
    skillGroups: normalizeSkillGroup,
    projects: normalizeProject,
    experience: normalizeExperience,
    certifications: normalizeCertification,
  } as const;

  for (const [name, normalize] of Object.entries(collections)) {
    const snap = await db.collection(name).get();
    const docs = snap.docs
      .map((d) => (normalize as (id: string, raw: unknown, w: Warn) => { order: number } | null)(d.id, toPlain(d.data()), warn))
      .filter(Boolean);
    if (name === "projects") dedupeSlugs(docs as Project[], warn);
    counts[name] = snap.size;
  }

  console.log(`\nFirestore project "${process.env.FIREBASE_PROJECT_ID}"`);
  for (const [name, n] of Object.entries(counts)) console.log(`  ${name.padEnd(15)} ${n} document(s)`);

  if (problems.length === 0) {
    console.log("\n✓ All content is valid.\n");
    return;
  }
  console.log(`\n⚠ ${problems.length} issue(s) — the website handles these safely, but you may want to fix them:\n`);
  for (const p of problems) console.log(`  • ${p}`);
  console.log("");
}

main().catch((error) => fail(String(error)));
