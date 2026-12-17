"use server";

import { del, head } from "@vercel/blob";
import { updateTag } from "next/cache";
import { assertAdmin } from "../auth";
import { seedProfile } from "../seed";
import { ALL_CACHE_TAGS, CACHE_TAGS, type CacheTag } from "../tags";
import type { Project, ProjectStatus } from "../types";
import {
  normalizeCertification,
  normalizeExperience,
  normalizeProfile,
  normalizeProject,
  normalizeSkillGroup,
  strict,
} from "../validate";
import {
  deleteDoc,
  findProjectBySlug,
  getDoc,
  getProfileForEdit,
  getProject,
  listCollection,
  newId,
  nextOrder,
  writeDoc,
  writeOrder,
  writeProfile,
  type CollectionName,
} from "./data";
import { isBlobUrl, MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "./media";
import { findUsages } from "./usage";

/**
 * CMS mutations. Every action is a public POST endpoint, so each one:
 *  1. verifies the admin session (assertAdmin),
 *  2. validates its input with the same normalizers the public site uses —
 *     in strict mode, so any problem blocks the save,
 *  3. writes to Firestore, then expires only the affected cache tags.
 * Return values are small result objects; nothing raw goes back to the client.
 */

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; errors: string[] };

const fail = (...errors: string[]): { ok: false; errors: string[] } => ({ ok: false, errors });
const now = () => new Date().toISOString();

/** Run an action body as the admin, turning thrown errors into a result. */
async function asAdmin<T>(body: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Not authorized.");
  }
  try {
    return await body();
  } catch (error) {
    console.error("[admin]", error);
    return fail("Saving failed on the server. Try again; if it keeps failing, check the server logs.");
  }
}

function refresh(...tags: CacheTag[]) {
  for (const tag of tags) updateTag(tag);
}

const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });

/* ------------------------------------------------------------------ */
/* Site                                                                */
/* ------------------------------------------------------------------ */

/** Expire every public cache tag (after editing in the Firebase Console). */
export async function refreshSite(): Promise<ActionResult> {
  return asAdmin(async () => {
    refresh(...ALL_CACHE_TAGS);
    return ok(undefined);
  });
}

export async function saveProfile(input: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    const { value, errors } = strict((w) => normalizeProfile(input, seedProfile, w));
    if (!value || errors.length) return fail(...errors);
    await writeProfile({ ...value, updatedAt: now() });
    refresh(CACHE_TAGS.profile);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const STATUSES: readonly ProjectStatus[] = ["draft", "published", "archived"];

/** What a project needs before it can be public. */
function publishProblems(p: Project): string[] {
  const out: string[] = [];
  if (!p.summary) out.push("Add a summary before publishing.");
  if (!p.role) out.push("Add your role before publishing.");
  if (!p.startDate && !p.dateLabel) out.push("Add a start date (or a date label) before publishing.");
  if (p.cover.url && !p.cover.alt) out.push("Add alt text for the cover image before publishing.");
  return out;
}

/** Create (id = null) or replace a project. Returns the document id. */
export async function saveProject(id: string | null, input: unknown): Promise<ActionResult<string>> {
  return asAdmin(async () => {
    const existing = id ? await getProject(id) : null;
    if (id && !existing) return fail("This project no longer exists. It may have been deleted.");

    const docId = id ?? (await newId("projects", String((input as { slug?: unknown })?.slug ?? "") || "project"));
    const { value, errors } = strict((w) => normalizeProject(docId, input, w));
    if (!value || errors.length) return fail(...errors);

    const clash = await findProjectBySlug(value.slug, docId);
    if (clash) return fail(`The URL slug “${value.slug}” is already used by another project.`);
    if (value.status === "published") {
      const problems = publishProblems(value);
      if (problems.length) return fail(...problems);
    }

    const stamp = now();
    await writeDoc("projects", docId, {
      ...value,
      order: existing ? value.order : await nextOrder("projects"),
      createdAt: existing?.createdAt ?? stamp,
      updatedAt: stamp,
      publishedAt: value.status === "published" ? (existing?.publishedAt ?? stamp) : existing?.publishedAt,
    });
    refresh(CACHE_TAGS.projects);
    return ok(docId);
  });
}

/** Draft → Publish → Archive workflow from the list or editor. */
export async function setProjectStatus(id: string, status: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!STATUSES.includes(status as ProjectStatus)) return fail("Unknown status.");
    const project = await getProject(id);
    if (!project) return fail("This project no longer exists.");
    const next = status as ProjectStatus;
    if (next === "published") {
      const problems = publishProblems(project);
      if (problems.length) return fail(...problems);
    }
    const stamp = now();
    await writeDoc("projects", id, {
      ...project,
      status: next,
      updatedAt: stamp,
      publishedAt: next === "published" ? (project.publishedAt ?? stamp) : project.publishedAt,
    });
    refresh(CACHE_TAGS.projects);
    return ok(undefined);
  });
}

export async function deleteProject(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!(await getProject(id))) return fail("This project no longer exists.");
    await deleteDoc("projects", id);
    refresh(CACHE_TAGS.projects);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Skill groups, experience, certifications                            */
/* ------------------------------------------------------------------ */

export async function saveSkillGroup(id: string | null, input: unknown): Promise<ActionResult<string>> {
  return asAdmin(async () => {
    const existing = id ? await getDoc("skillGroups", id) : null;
    if (id && !existing) return fail("This skill group no longer exists.");
    const docId = id ?? (await newId("skillGroups", String((input as { title?: unknown })?.title ?? "")));
    const { value, errors } = strict((w) => normalizeSkillGroup(docId, input, w));
    if (!value || errors.length) return fail(...errors);

    // A skill's "applied in" project must exist, or the Skills page links nowhere.
    const slugs = new Set((await listCollection("projects")).items.map((p) => p.slug));
    const broken = value.skills.filter((s) => s.appliedProjectSlug && !slugs.has(s.appliedProjectSlug));
    if (broken.length) {
      return fail(...broken.map((s) => `Skill “${s.name}”: no project has the slug “${s.appliedProjectSlug}”.`));
    }
    const names = value.skills.map((s) => s.name.toLowerCase());
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    if (dupes.length) return fail(`Skill names must be unique in a group: “${dupes[0]}” appears twice.`);

    await writeDoc("skillGroups", docId, {
      ...value,
      skills: value.skills.map((s, i) => ({ ...s, order: (i + 1) * 10 })),
      order: existing ? value.order : await nextOrder("skillGroups"),
      updatedAt: now(),
    });
    refresh(CACHE_TAGS.skills);
    return ok(docId);
  });
}

export async function saveExperience(id: string | null, input: unknown): Promise<ActionResult<string>> {
  return asAdmin(async () => {
    const existing = id ? await getDoc("experience", id) : null;
    if (id && !existing) return fail("This entry no longer exists.");
    const base = input as { organization?: unknown; role?: unknown };
    const docId = id ?? (await newId("experience", String(base?.organization || base?.role || "entry")));
    const { value, errors } = strict((w) => normalizeExperience(docId, input, w));
    if (!value || errors.length) return fail(...errors);
    await writeDoc("experience", docId, {
      ...value,
      order: existing ? value.order : await nextOrder("experience"),
      updatedAt: now(),
    });
    refresh(CACHE_TAGS.experience);
    return ok(docId);
  });
}

export async function saveCertification(id: string | null, input: unknown): Promise<ActionResult<string>> {
  return asAdmin(async () => {
    const existing = id ? await getDoc("certifications", id) : null;
    if (id && !existing) return fail("This certification no longer exists.");
    const docId = id ?? (await newId("certifications", String((input as { title?: unknown })?.title ?? "")));
    const { value, errors } = strict((w) => normalizeCertification(docId, input, w));
    if (!value || errors.length) return fail(...errors);
    await writeDoc("certifications", docId, {
      ...value,
      order: existing ? value.order : await nextOrder("certifications"),
      updatedAt: now(),
    });
    refresh(CACHE_TAGS.certifications);
    return ok(docId);
  });
}

const TAG_FOR: Partial<Record<CollectionName, CacheTag>> = {
  projects: CACHE_TAGS.projects,
  skillGroups: CACHE_TAGS.skills,
  experience: CACHE_TAGS.experience,
  certifications: CACHE_TAGS.certifications,
};

const ORDERABLE = ["projects", "skillGroups", "experience", "certifications"] as const;
type Orderable = (typeof ORDERABLE)[number];
const isOrderable = (v: unknown): v is Orderable => (ORDERABLE as readonly unknown[]).includes(v);

export async function deleteItem(collection: unknown, id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isOrderable(collection) || collection === "projects") return fail("Unknown list.");
    if (!(await getDoc(collection, id))) return fail("This item no longer exists.");
    await deleteDoc(collection, id);
    refresh(TAG_FOR[collection]!);
    return ok(undefined);
  });
}

/** Save a new display order for a list (ids in the order they should appear). */
export async function reorder(collection: unknown, ids: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    if (!isOrderable(collection)) return fail("Unknown list.");
    if (!Array.isArray(ids) || !ids.every((x) => typeof x === "string") || ids.length > 500) {
      return fail("Invalid order.");
    }
    await writeOrder(collection, ids);
    refresh(TAG_FOR[collection]!);
    return ok(undefined);
  });
}

/* ------------------------------------------------------------------ */
/* Media (files live in Vercel Blob; metadata in Firestore `media`)    */
/* ------------------------------------------------------------------ */

const isBlobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Record a file the browser just uploaded to Blob. The URL comes from the
 * client, so confirm with Blob that it really exists in this store before
 * trusting its size and type.
 */
export async function registerMedia(input: unknown): Promise<ActionResult<string>> {
  return asAdmin(async () => {
    if (!isBlobConfigured()) return fail("Uploads aren't set up yet: BLOB_READ_WRITE_TOKEN is missing.");
    const { url, alt } = (input ?? {}) as { url?: unknown; alt?: unknown };
    if (typeof url !== "string" || !isBlobUrl(url)) return fail("That file isn't in this site's Blob store.");

    const info = await head(url).catch(() => null);
    if (!info) return fail("The upload couldn't be found in Blob storage. Try uploading again.");
    if (!UPLOAD_TYPES.includes(info.contentType) || info.size > MAX_UPLOAD_BYTES) {
      await del(url).catch(() => {});
      return fail("That file type or size isn't allowed.");
    }

    const id = await newId("media", info.pathname.replace(/\.[^.]+$/, "").slice(0, 60));
    await writeDoc("media", id, {
      url: info.url,
      path: info.pathname,
      fileName: info.pathname.split("/").pop() ?? info.pathname,
      contentType: info.contentType,
      size: info.size,
      alt: typeof alt === "string" ? alt.trim().slice(0, 300) : "",
      createdAt: now(),
    });
    return ok(id);
  });
}

export async function updateMedia(id: string, input: unknown): Promise<ActionResult> {
  return asAdmin(async () => {
    const item = await getDoc("media", id);
    if (!item) return fail("This file no longer exists.");
    const r = (input ?? {}) as Record<string, unknown>;
    const text = (k: string, max = 300) => (typeof r[k] === "string" ? (r[k] as string).trim().slice(0, max) : "");
    await writeDoc("media", id, {
      ...item,
      alt: text("alt"),
      caption: text("caption") || undefined,
      attribution: text("attribution") || undefined,
    });
    return ok(undefined);
  });
}

/** Delete a file — refused while any content still uses it. */
export async function deleteMedia(id: string): Promise<ActionResult> {
  return asAdmin(async () => {
    const item = await getDoc("media", id);
    if (!item) return fail("This file no longer exists.");

    const [profile, projects, certifications] = await Promise.all([
      getProfileForEdit(),
      listCollection("projects").then((r) => r.items),
      listCollection("certifications").then((r) => r.items),
    ]);
    const usages = findUsages(item.url, { profile, projects, certifications });
    if (usages.length) return fail(`Still in use: ${usages.join(", ")}. Replace it there first.`);

    if (isBlobUrl(item.url)) {
      if (!isBlobConfigured()) return fail("Uploads aren't set up yet: BLOB_READ_WRITE_TOKEN is missing.");
      await del(item.url);
    }
    await deleteDoc("media", id);
    return ok(undefined);
  });
}
