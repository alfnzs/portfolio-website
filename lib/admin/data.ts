import "server-only";
import { adminDb } from "../firebase/admin";
import { slugify } from "../format";
import { toPlain } from "../plain";
import { seedProfile } from "../seed";
import type { Certification, Experience, Project, SiteProfile, SkillGroup } from "../types";
import {
  normalizeCertification,
  normalizeExperience,
  normalizeMedia,
  normalizeProfile,
  normalizeProject,
  normalizeSkillGroup,
  type Warn,
} from "../validate";

/**
 * CMS data access — uncached, and unlike lib/content.ts it includes drafts,
 * archived projects and hidden skills. Callers must have checked the admin
 * session first (pages: requireAdmin, actions: assertAdmin).
 */

export type CollectionName = "projects" | "skillGroups" | "experience" | "certifications" | "media";

type Normalizer<T> = (id: string, raw: unknown, warn: Warn) => T | null;

const NORMALIZERS = {
  projects: normalizeProject,
  skillGroups: normalizeSkillGroup,
  experience: normalizeExperience,
  certifications: normalizeCertification,
  media: normalizeMedia,
} satisfies Record<CollectionName, Normalizer<unknown>>;

type ItemOf<C extends CollectionName> = NonNullable<ReturnType<(typeof NORMALIZERS)[C]>>;

/** Every document in a collection, normalized, plus the problems found. */
export async function listCollection<C extends CollectionName>(
  name: C,
): Promise<{ items: ItemOf<C>[]; issues: string[] }> {
  const issues: string[] = [];
  const normalize = NORMALIZERS[name] as Normalizer<ItemOf<C>>;
  const snap = await adminDb().collection(name).get();
  const items = snap.docs
    .map((d) => normalize(d.id, toPlain(d.data()), (m) => issues.push(m)))
    .filter((x): x is ItemOf<C> => x !== null);
  // Media: newest first. Everything else: display order.
  const key = (x: unknown) => x as { order?: number; createdAt?: string };
  items.sort((a, b) =>
    name === "media"
      ? (key(b).createdAt ?? "").localeCompare(key(a).createdAt ?? "")
      : (key(a).order ?? 0) - (key(b).order ?? 0),
  );
  return { items, issues };
}

export async function getDoc<C extends CollectionName>(name: C, id: string): Promise<ItemOf<C> | null> {
  const snap = await adminDb().collection(name).doc(id).get();
  if (!snap.exists) return null;
  const normalize = NORMALIZERS[name] as Normalizer<ItemOf<C>>;
  return normalize(id, toPlain(snap.data()), () => {});
}

export const getProject = (id: string) => getDoc("projects", id) as Promise<Project | null>;
export const getSkillGroup = (id: string) => getDoc("skillGroups", id) as Promise<SkillGroup | null>;
export const getExperienceItem = (id: string) => getDoc("experience", id) as Promise<Experience | null>;
export const getCertification = (id: string) => getDoc("certifications", id) as Promise<Certification | null>;

export async function getProfileForEdit(): Promise<SiteProfile> {
  return (await getProfileWithIssues()).profile;
}

/** The profile plus anything the public site had to fill in or fix. */
export async function getProfileWithIssues(): Promise<{ profile: SiteProfile; issues: string[] }> {
  const issues: string[] = [];
  const snap = await adminDb().doc("settings/profile").get();
  if (!snap.exists) issues.push("settings/profile doesn't exist yet — the site shows the starter profile.");
  const profile = normalizeProfile(snap.exists ? toPlain(snap.data()) : {}, seedProfile, (m) => issues.push(m));
  return { profile, issues };
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

/** Drop `undefined` (Firestore rejects it) and the id (it's the doc key). */
function toStored<T extends object>(value: T): Record<string, unknown> {
  const plain = JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  delete plain.id;
  return plain;
}

/** Replace a whole document, so fields removed in the CMS disappear. */
export async function writeDoc(name: CollectionName, id: string, value: object): Promise<void> {
  await adminDb().collection(name).doc(id).set(toStored(value));
}

export async function writeProfile(value: SiteProfile): Promise<void> {
  await adminDb().doc("settings/profile").set(toStored(value));
}

export async function deleteDoc(name: CollectionName, id: string): Promise<void> {
  await adminDb().collection(name).doc(id).delete();
}

export async function docExists(name: CollectionName, id: string): Promise<boolean> {
  return (await adminDb().collection(name).doc(id).get()).exists;
}

/** A readable, unused document id based on `base` ("my-project", "my-project-2", …). */
export async function newId(name: CollectionName, base: string): Promise<string> {
  const root = slugify(base) || "item";
  for (let n = 1; n < 100; n++) {
    const id = n === 1 ? root : `${root}-${n}`;
    if (id === "new") continue; // reserved: /admin/<list>/new is the create form
    if (!(await docExists(name, id))) return id;
  }
  return `${root}-${Date.now()}`;
}

/** Order value that puts a new document at the end of its list. */
export async function nextOrder(name: CollectionName): Promise<number> {
  const snap = await adminDb().collection(name).select("order").get();
  const max = snap.docs.reduce((m, d) => {
    const o = d.get("order");
    return typeof o === "number" && Number.isFinite(o) ? Math.max(m, o) : m;
  }, 0);
  return max + 10;
}

/** Store the given id order as order = 10, 20, 30… (ids not found are ignored). */
export async function writeOrder(name: CollectionName, ids: string[]): Promise<void> {
  const db = adminDb();
  const refs = ids.map((id) => db.collection(name).doc(id));
  const snaps = await db.getAll(...refs);
  const batch = db.batch();
  snaps.forEach((snap, i) => {
    if (snap.exists) batch.update(snap.ref, { order: (i + 1) * 10 });
  });
  await batch.commit();
}

/** Another project already using this slug, if any. */
export async function findProjectBySlug(slug: string, exceptId: string): Promise<string | null> {
  const snap = await adminDb().collection("projects").where("slug", "==", slug).get();
  return snap.docs.find((d) => d.id !== exceptId)?.id ?? null;
}
