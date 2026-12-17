/**
 * Load the dummy seed content (lib/seed.ts) into Firestore.
 *
 *   npm run seed               create documents that don't exist yet (safe to re-run)
 *   npm run seed -- --dry-run  show what would be written, write nothing
 *   npm run seed -- --force    overwrite existing documents with the seed data
 *
 * Uses only Firestore (free on the Spark plan).
 */
import { args, fail, hasFlag, scriptDb } from "./lib";
import {
  seedCertifications,
  seedExperience,
  seedProfile,
  seedProjects,
  seedSkillGroups,
} from "../lib/seed";
import {
  normalizeCertification,
  normalizeExperience,
  normalizeProfile,
  normalizeProject,
  normalizeSkillGroup,
} from "../lib/validate";

const dryRun = hasFlag("--dry-run");
const force = hasFlag("--force");
const unknown = args.filter((a) => !["--dry-run", "--force"].includes(a));
if (unknown.length) fail(`Unknown option(s): ${unknown.join(" ")}. Use --dry-run or --force.`);

type Doc = { path: string; data: Record<string, unknown> };

const now = new Date().toISOString();
/** The document ID is the Firestore key, so it isn't stored as a field. */
const withoutId = (item: { id: string }) => {
  const rest: Record<string, unknown> = { ...item };
  delete rest.id;
  return rest;
};

const docs: Doc[] = [
  { path: "settings/profile", data: { ...seedProfile, updatedAt: now } },
  ...seedSkillGroups.map((g) => ({ path: `skillGroups/${g.id}`, data: { ...withoutId(g), updatedAt: now } })),
  ...seedProjects.map((p) => ({
    path: `projects/${p.id}`,
    data: { ...withoutId(p), createdAt: now, updatedAt: now, publishedAt: p.status === "published" ? now : undefined },
  })),
  ...seedExperience.map((e) => ({ path: `experience/${e.id}`, data: { ...withoutId(e), updatedAt: now } })),
  ...seedCertifications.map((c) => ({ path: `certifications/${c.id}`, data: { ...withoutId(c), updatedAt: now } })),
];

/** The seed must pass the same validation the website applies. */
function checkSeedIsValid() {
  const problems: string[] = [];
  const warn = (m: string) => problems.push(m);
  normalizeProfile(seedProfile, seedProfile, warn);
  seedSkillGroups.forEach((g) => normalizeSkillGroup(g.id, g, warn));
  seedProjects.forEach((p) => normalizeProject(p.id, p, warn));
  seedExperience.forEach((e) => normalizeExperience(e.id, e, warn));
  seedCertifications.forEach((c) => normalizeCertification(c.id, c, warn));
  if (problems.length) fail(`lib/seed.ts has invalid content:\n  ${problems.join("\n  ")}`);
}

async function main() {
  checkSeedIsValid();
  const db = scriptDb();
  console.log(`\nSeeding Firestore project "${process.env.FIREBASE_PROJECT_ID}"${dryRun ? " (dry run)" : ""}…\n`);

  const result = { created: 0, overwritten: 0, skipped: 0 };

  for (const { path, data } of docs) {
    const ref = db.doc(path);
    const exists = (await ref.get()).exists;

    if (exists && !force) {
      result.skipped++;
      console.log(`  · skip       ${path} (already exists)`);
      continue;
    }
    if (!dryRun) await ref.set(data);
    result[exists ? "overwritten" : "created"]++;
    console.log(`  ${exists ? "↻ overwrite " : "+ create    "}${path}`);
  }

  console.log(
    `\n${dryRun ? "Would have" : "Done:"} created ${result.created}, overwritten ${result.overwritten}, skipped ${result.skipped}.`,
  );
  if (result.skipped && !force) console.log("Existing documents were left untouched. Use --force to overwrite them.");
  if (!dryRun && result.created + result.overwritten > 0) {
    console.log("If the site is already deployed, run `npm run revalidate` so it shows the new content.");
  }
  console.log("");
}

main().catch((error) => fail(String(error)));
