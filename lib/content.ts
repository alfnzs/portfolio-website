import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { adminDb, isFirebaseConfigured } from "./firebase/admin";
import { sortProjects } from "./format";
import { toPlain } from "./plain";
import {
  seedCertifications,
  seedExperience,
  seedProfile,
  seedProjects,
  seedSkillGroups,
} from "./seed";
import { CACHE_TAGS } from "./tags";
import type { Certification, Experience, Project, SiteProfile, SkillGroup } from "./types";
import {
  dedupeSlugs,
  normalizeCertification,
  normalizeExperience,
  normalizeProfile,
  normalizeProject,
  normalizeSkillGroup,
  type Warn,
} from "./validate";

/**
 * Public, cached content reads.
 *
 * Each reader is a `use cache` function with a long lifetime and a tag, so
 * public pages are prerendered. To show new Firestore content, expire the
 * tag: POST /api/revalidate (`npm run revalidate`), or — in Phase 4 — the
 * CMS does it automatically after saving.
 *
 * Everything read from Firestore passes through lib/validate.ts first.
 * Without Firebase config (local dev only), the dummy seed content is used.
 */

const warn: Warn = (message) => console.warn(`[content] ${message}`);

/**
 * Read a whole collection and normalize each document. Sorting happens here,
 * not with Firestore's orderBy — orderBy silently drops documents that have
 * no `order` field.
 */
async function readCollection<T extends { order: number }>(
  name: string,
  normalize: (id: string, raw: unknown, warn: Warn) => T | null,
): Promise<T[]> {
  const snap = await adminDb()
    .collection(name)
    .get()
    .catch((error: unknown) => {
      throw new Error(
        `[content] Could not read Firestore collection "${name}". Check that Firestore is created and the service-account variables are correct. ${String(error)}`,
      );
    });
  return snap.docs
    .map((d) => normalize(d.id, toPlain(d.data()), warn))
    .filter((x): x is T => x !== null)
    .sort((a, b) => a.order - b.order);
}

export async function getProfile(): Promise<SiteProfile> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.profile);

  if (!isFirebaseConfigured) return seedProfile;
  const snap = await adminDb().doc("settings/profile").get();
  if (!snap.exists) warn("settings/profile does not exist — using default profile. Run `npm run seed`.");
  return normalizeProfile(snap.exists ? toPlain(snap.data()) : {}, seedProfile, warn);
}

/** All projects, any status — internal; public readers filter to published. */
async function getAllProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.projects);

  if (!isFirebaseConfigured) return seedProjects;
  return dedupeSlugs(await readCollection("projects", normalizeProject), warn);
}

/** Published projects, QA / Testing first, then display order (PUB-03). */
export async function getPublishedProjects(): Promise<Project[]> {
  const all = await getAllProjects();
  return sortProjects(all.filter((p) => p.status === "published"));
}

export async function getPublishedProject(slug: string): Promise<Project | null> {
  const all = await getPublishedProjects();
  return all.find((p) => p.slug === slug) ?? null;
}

/** Skill groups with only skills marked visible. Empty groups are dropped. */
export async function getSkillGroups(): Promise<SkillGroup[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.skills);

  const groups = isFirebaseConfigured
    ? await readCollection("skillGroups", normalizeSkillGroup)
    : seedSkillGroups;

  return groups
    .map((g) => ({
      ...g,
      skills: [...g.skills].filter((s) => s.visible).sort((a, b) => a.order - b.order),
    }))
    .filter((g) => g.skills.length > 0);
}

export async function getExperience(): Promise<Experience[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.experience);

  if (!isFirebaseConfigured) return seedExperience;
  return readCollection("experience", normalizeExperience);
}

export async function getCertifications(): Promise<Certification[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.certifications);

  if (!isFirebaseConfigured) return seedCertifications;
  return readCollection("certifications", normalizeCertification);
}
