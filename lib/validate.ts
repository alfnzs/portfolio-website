/**
 * Normalize Firestore documents into the shapes in lib/types.ts.
 *
 * Content is hand-editable in the Firebase Console, so nothing read from
 * Firestore is trusted. Every field is checked; wrong types are coerced when
 * the intent is obvious (e.g. "3" → 3, a multi-line string → a list) and
 * otherwise replaced with a safe default. Each fix is reported through
 * `warn` so it shows up in server/build logs.
 *
 * Safety defaults "fail closed":
 *  - unknown project status      → "draft"   (not public)
 *  - missing skill `visible`     → false     (hidden)
 *  - missing artifact `sanitized`→ false     (hidden)
 *  - document without slug/title → skipped
 */
import type {
  Certification,
  Experience,
  ExperienceType,
  ImageRef,
  LinkRef,
  MediaItem,
  Project,
  ProjectCategory,
  ProjectStatus,
  QAArtifact,
  QAArtifactType,
  SiteProfile,
  Skill,
  SkillGroup,
} from "./types";

export type Warn = (message: string) => void;

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** Field readers bound to one document, so warnings name doc + field. */
function reader(where: string, raw: unknown, warn: Warn) {
  const doc: Obj = isObj(raw) ? raw : {};
  if (!isObj(raw)) warn(`${where}: expected an object, got ${describe(raw)}.`);

  const bad = (field: string, value: unknown, expected: string) =>
    warn(`${where}.${field}: expected ${expected}, got ${describe(value)} — using a default.`);

  return {
    has: (field: string) => doc[field] !== undefined && doc[field] !== null && doc[field] !== "",

    str(field: string, fallback = ""): string {
      const v = doc[field];
      if (v === undefined || v === null) return fallback;
      if (typeof v === "string") return v.trim();
      if (typeof v === "number" || typeof v === "boolean") return String(v);
      bad(field, v, "text");
      return fallback;
    },

    optStr(field: string): string | undefined {
      const v = this.str(field);
      return v || undefined;
    },

    /** A link target: http(s), mailto:, or a site path. Anything else is dropped. */
    url(field: string, fallback = ""): string {
      const v = this.str(field);
      if (!v) return fallback;
      if (isSafeUrl(v)) return v;
      bad(field, v, "a link starting with https://, mailto: or /");
      return fallback;
    },

    optUrl(field: string): string | undefined {
      return this.url(field) || undefined;
    },

    num(field: string, fallback: number): number {
      const v = doc[field];
      if (v === undefined || v === null || v === "") return fallback;
      const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
      if (Number.isFinite(n)) return n;
      bad(field, v, "a number");
      return fallback;
    },

    optNum(field: string): number | undefined {
      const v = doc[field];
      if (v === undefined || v === null || v === "") return undefined;
      const n = this.num(field, NaN);
      return Number.isFinite(n) ? n : undefined;
    },

    bool(field: string, fallback: boolean): boolean {
      const v = doc[field];
      if (v === undefined || v === null) return fallback;
      if (typeof v === "boolean") return v;
      if (v === "true") return true;
      if (v === "false") return false;
      bad(field, v, "true/false");
      return fallback;
    },

    oneOf<T extends string>(field: string, allowed: readonly T[], fallback: T): T {
      const v = doc[field];
      if (typeof v === "string" && (allowed as readonly string[]).includes(v)) return v as T;
      if (v !== undefined) bad(field, v, `one of ${allowed.join(" | ")}`);
      return fallback;
    },

    /** List of strings. A single string is split on new lines. */
    strList(field: string): string[] {
      const v = doc[field];
      if (v === undefined || v === null) return [];
      if (typeof v === "string") return v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (Array.isArray(v)) {
        const out = v.filter((x): x is string | number => typeof x === "string" || typeof x === "number");
        if (out.length !== v.length) bad(field, v, "a list of text");
        return out.map((x) => String(x).trim()).filter(Boolean);
      }
      bad(field, v, "a list of text");
      return [];
    },

    /** "YYYY-MM" (also accepts "YYYY-MM-DD…" and converted timestamps). */
    month(field: string, fallback = ""): string {
      const v = this.str(field);
      if (!v) return fallback;
      const m = /^(\d{4})(?:-(\d{1,2}))?/.exec(v);
      const [, year, month] = m ?? [];
      if (year) return month ? `${year}-${month.padStart(2, "0")}` : year;
      bad(field, v, 'a date like "2025-02"');
      return fallback;
    },

    image(field: string, fallback: ImageRef): ImageRef {
      return toImage(`${where}.${field}`, doc[field], fallback, warn);
    },

    images(field: string): ImageRef[] {
      return this.objList(field)
        .map((item, i) => toImage(`${where}.${field}[${i}]`, item, { url: "", alt: "" }, warn))
        .filter((img) => img.url);
    },

    links(field: string): LinkRef[] {
      return this.objList(field)
        .map((item, i) => {
          const r = reader(`${where}.${field}[${i}]`, item, warn);
          return { label: r.str("label"), url: r.url("url") };
        })
        .filter((l) => l.url && l.label);
    },

    objList(field: string): unknown[] {
      const v = doc[field];
      if (v === undefined || v === null) return [];
      if (Array.isArray(v)) return v;
      bad(field, v, "a list");
      return [];
    },

    obj(field: string): Obj | undefined {
      const v = doc[field];
      if (v === undefined || v === null) return undefined;
      if (isObj(v)) return v;
      bad(field, v, "an object");
      return undefined;
    },

    raw: doc,
  };
}

/** An image is { url, alt, caption? }; a bare URL string is also accepted. */
function toImage(where: string, v: unknown, fallback: ImageRef, warn: Warn): ImageRef {
  if (v === undefined || v === null) return fallback;
  if (typeof v === "string") {
    if (!v.trim() || isSafeUrl(v.trim())) return { url: v.trim(), alt: fallback.alt };
    warn(`${where}: expected a link starting with https:// or /, got "${v.slice(0, 40)}" — using a default.`);
    return fallback;
  }
  if (!isObj(v)) {
    warn(`${where}: expected an object with url and alt, got ${describe(v)} — using a default.`);
    return fallback;
  }
  const rawUrl = typeof v.url === "string" ? v.url.trim() : "";
  if (rawUrl && !isSafeUrl(rawUrl)) warn(`${where}.url: expected a link starting with https:// or /, got "${rawUrl.slice(0, 40)}" — using a default.`);
  const url = rawUrl && isSafeUrl(rawUrl) ? rawUrl : fallback.url;
  const alt = typeof v.alt === "string" && v.alt.trim() ? v.alt.trim() : fallback.alt;
  if (url && !alt) warn(`${where}.alt: missing alt text.`);
  const caption = typeof v.caption === "string" && v.caption.trim() ? v.caption.trim() : undefined;
  return { url, alt, ...(caption ? { caption } : {}) };
}

function describe(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "a list";
  if (typeof v === "string") return `"${v.length > 40 ? `${v.slice(0, 40)}…` : v}"`;
  return typeof v;
}

/**
 * Content can be typed into the Console or the CMS, so link targets are
 * restricted to schemes that can't run script: http(s), mailto:, or a path
 * on this site. Blocks javascript:, data:, vbscript:, protocol-relative //…
 */
export function isSafeUrl(value: string): boolean {
  const v = value.trim();
  if (v.startsWith("/")) return !v.startsWith("//") && !v.startsWith("/\\");
  return /^(https?:\/\/[^\s/]|mailto:)/i.test(v);
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LAST = Number.MAX_SAFE_INTEGER; // documents without `order` go last

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

/**
 * Missing or invalid profile fields fall back to `defaults` (the seed
 * profile) field by field — nested objects included — so a partial edit
 * never blanks out unrelated fields. Each fallback is reported.
 */
export function normalizeProfile(raw: unknown, defaults: SiteProfile, warn: Warn): SiteProfile {
  const where = "settings/profile";
  const r = reader(where, raw ?? {}, warn);
  const text = (field: keyof SiteProfile & string) => {
    const v = r.str(field);
    if (!v) warn(`${where}.${field}: missing — using the default.`);
    return v || (defaults[field] as string);
  };
  const link = (field: "linkedin" | "github" | "cvUrl") => {
    const v = r.url(field);
    if (!v && !r.has(field)) warn(`${where}.${field}: missing — using the default.`);
    return v || defaults[field];
  };
  const list = (field: keyof SiteProfile & string) => {
    const v = r.strList(field);
    if (!v.length) warn(`${where}.${field}: missing or empty — using the default.`);
    return v.length ? v : (defaults[field] as string[]);
  };

  const seo = reader(`${where}.seo`, r.obj("seo") ?? {}, warn);
  const photo = r.image("photo", defaults.photo);
  const cvUpdated = r.month("cvUpdated");

  return {
    name: text("name"),
    headline: text("headline"),
    // Optional: an empty string is a deliberate "show nothing"; only a missing field uses the default.
    headlineHighlight: r.str("headlineHighlight", defaults.headlineHighlight),
    currentStatus: r.str("currentStatus", defaults.currentStatus),
    positioning: text("positioning"),
    supportingMessage: text("supportingMessage"),
    bio: list("bio"),
    whyDevSupportsQa: list("whyDevSupportsQa"),
    workStyle: list("workStyle"),
    photo,
    location: text("location"),
    availability: text("availability"),
    email: text("email"),
    linkedin: link("linkedin"),
    github: link("github"),
    cvUrl: link("cvUrl"),
    cvUpdated: cvUpdated || undefined,
    evidence: list("evidence"),
    footerText: text("footerText"),
    seo: {
      title: seo.str("title") || defaults.seo.title,
      description: seo.str("description") || defaults.seo.description,
      ogImage: seo.optUrl("ogImage"),
    },
    updatedAt: r.optStr("updatedAt"),
  };
}

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

function normalizeSkill(raw: unknown, where: string, index: number, warn: Warn): Skill | null {
  const r = reader(where, raw, warn);
  const name = r.str("name");
  if (!name) {
    warn(`${where}: skipped — a skill needs a name.`);
    return null;
  }
  return {
    id: r.str("id") || `skill-${index}`,
    name,
    usage: r.str("usage"),
    appliedProjectSlug: r.optStr("appliedProjectSlug"),
    appliedContext: r.str("appliedContext"),
    value: r.str("value"),
    experienceLabel: r.str("experienceLabel"),
    visible: r.bool("visible", false),
    order: r.num("order", index),
  };
}

export function normalizeSkillGroup(id: string, raw: unknown, warn: Warn): SkillGroup | null {
  const where = `skillGroups/${id}`;
  const r = reader(where, raw, warn);
  const title = r.str("title");
  if (!title) {
    warn(`${where}: skipped — a skill group needs a title.`);
    return null;
  }
  const skills = r
    .objList("skills")
    .map((s, i) => normalizeSkill(s, `${where}.skills[${i}]`, i, warn))
    .filter((s): s is Skill => s !== null)
    .sort((a, b) => a.order - b.order);

  return {
    id,
    title,
    description: r.str("description"),
    skills,
    order: r.num("order", LAST),
    updatedAt: r.optStr("updatedAt"),
  };
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const CATEGORIES: readonly ProjectCategory[] = ["qa", "web"];
const STATUSES: readonly ProjectStatus[] = ["draft", "published", "archived"];
const ARTIFACT_TYPES: readonly QAArtifactType[] = ["scenario", "test-case", "defect", "checklist", "link"];
const SEVERITIES = ["low", "medium", "high", "critical"] as const;

function normalizeArtifact(raw: unknown, where: string, index: number, warn: Warn): QAArtifact | null {
  const r = reader(where, raw, warn);
  const title = r.str("title");
  if (!title) {
    warn(`${where}: skipped — an artifact needs a title.`);
    return null;
  }
  const severity = r.has("severity") ? r.oneOf("severity", SEVERITIES, "medium") : undefined;
  return {
    id: r.str("id") || `artifact-${index}`,
    type: r.oneOf("type", ARTIFACT_TYPES, "scenario"),
    title,
    description: r.str("description"),
    steps: r.strList("steps"),
    expected: r.optStr("expected"),
    actual: r.optStr("actual"),
    severity,
    attachmentUrl: r.optUrl("attachmentUrl"),
    link: r.optUrl("link"),
    sanitized: r.bool("sanitized", false),
    order: r.num("order", index),
  };
}

export function normalizeProject(id: string, raw: unknown, warn: Warn): Project | null {
  const where = `projects/${id}`;
  const r = reader(where, raw, warn);
  const title = r.str("title");
  const slug = r.str("slug").toLowerCase();
  if (!title || !slug) {
    warn(`${where}: skipped — a project needs both "title" and "slug".`);
    return null;
  }
  if (!SLUG_RE.test(slug)) {
    warn(`${where}: skipped — slug "${slug}" may only contain a–z, 0–9 and single hyphens.`);
    return null;
  }

  const automationRaw = r.obj("automation");
  const automation = automationRaw
    ? (() => {
        const a = reader(`${where}.automation`, automationRaw, warn);
        const tool = a.str("tool");
        return tool
          ? { tool, workflow: a.str("workflow"), verifies: a.str("verifies"), complement: a.str("complement") }
          : undefined;
      })()
    : undefined;

  const seoRaw = r.obj("seo");
  const seo = seoRaw
    ? (() => {
        const s = reader(`${where}.seo`, seoRaw, warn);
        return { title: s.optStr("title"), description: s.optStr("description") };
      })()
    : undefined;

  return {
    id,
    slug,
    title,
    category: r.oneOf("category", CATEGORIES, "web"),
    status: r.oneOf("status", STATUSES, "draft"),
    featured: r.bool("featured", false),
    order: r.num("order", LAST),
    confidential: r.bool("confidential", false),
    summary: r.str("summary"),
    role: r.str("role"),
    organization: r.optStr("organization"),
    teamSize: r.optNum("teamSize"),
    startDate: r.month("startDate"),
    endDate: r.month("endDate") || undefined,
    dateLabel: r.optStr("dateLabel"),
    technologies: r.strList("technologies"),
    highlights: r.strList("highlights"),
    cover: r.image("cover", { url: "", alt: title }),
    gallery: r.images("gallery"),
    links: r.links("links"),
    context: r.str("context"),
    scope: r.strList("scope"),
    approach: r.str("approach"),
    automation,
    verification: r.optStr("verification"),
    qaRelevance: r.optStr("qaRelevance"),
    outcome: r.str("outcome"),
    learnings: r.str("learnings"),
    qaArtifacts: r
      .objList("qaArtifacts")
      .map((a, i) => normalizeArtifact(a, `${where}.qaArtifacts[${i}]`, i, warn))
      .filter((a): a is QAArtifact => a !== null),
    seo,
    createdAt: r.optStr("createdAt"),
    updatedAt: r.optStr("updatedAt"),
    publishedAt: r.optStr("publishedAt"),
  };
}

/** Drop later projects that reuse an earlier project's slug (by order). */
export function dedupeSlugs(projects: Project[], warn: Warn): Project[] {
  const seen = new Set<string>();
  return [...projects]
    .sort((a, b) => a.order - b.order)
    .filter((p) => {
      if (seen.has(p.slug)) {
        warn(`projects/${p.id}: skipped — slug "${p.slug}" is already used by another project.`);
        return false;
      }
      seen.add(p.slug);
      return true;
    });
}

/* ------------------------------------------------------------------ */
/* Experience & certifications                                         */
/* ------------------------------------------------------------------ */

const EXPERIENCE_TYPES: readonly ExperienceType[] = ["work", "organization", "teaching", "education"];

export function normalizeExperience(id: string, raw: unknown, warn: Warn): Experience | null {
  const where = `experience/${id}`;
  const r = reader(where, raw, warn);
  const role = r.str("role");
  const organization = r.str("organization");
  if (!role && !organization) {
    warn(`${where}: skipped — needs a "role" or an "organization".`);
    return null;
  }
  return {
    id,
    organization,
    role,
    type: r.oneOf("type", EXPERIENCE_TYPES, "work"),
    location: r.optStr("location"),
    startDate: r.month("startDate"),
    endDate: r.month("endDate") || undefined,
    dateLabel: r.optStr("dateLabel"),
    description: r.str("description"),
    highlights: r.strList("highlights"),
    order: r.num("order", LAST),
    updatedAt: r.optStr("updatedAt"),
  };
}

export function normalizeCertification(id: string, raw: unknown, warn: Warn): Certification | null {
  const where = `certifications/${id}`;
  const r = reader(where, raw, warn);
  const title = r.str("title");
  if (!title) {
    warn(`${where}: skipped — a certification needs a title.`);
    return null;
  }
  return {
    id,
    title,
    issuer: r.str("issuer"),
    issuedDate: r.month("issuedDate"),
    expiryDate: r.month("expiryDate") || undefined,
    credentialUrl: r.optUrl("credentialUrl"),
    order: r.num("order", LAST),
    updatedAt: r.optStr("updatedAt"),
  };
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

export function normalizeMedia(id: string, raw: unknown, warn: Warn): MediaItem | null {
  const where = `media/${id}`;
  const r = reader(where, raw, warn);
  const url = r.url("url");
  if (!url) {
    warn(`${where}: skipped — a media item needs a url.`);
    return null;
  }
  return {
    id,
    url,
    path: r.str("path"),
    fileName: r.str("fileName") || url.split("/").pop() || "file",
    contentType: r.str("contentType"),
    size: r.num("size", 0),
    alt: r.str("alt"),
    caption: r.optStr("caption"),
    attribution: r.optStr("attribution"),
    createdAt: r.str("createdAt"),
  };
}

/* ------------------------------------------------------------------ */
/* Strict mode (CMS saves)                                             */
/* ------------------------------------------------------------------ */

/**
 * Run a normalizer and collect its warnings. The CMS refuses to save when
 * there are any, so stored data never depends on the public site's
 * fallbacks. Warnings start with the document path; strip it for display.
 */
export function strict<T>(run: (warn: Warn) => T | null): { value: T | null; errors: string[] } {
  const errors: string[] = [];
  const value = run((message) =>
    errors.push(
      message
        .replace(/^[a-zA-Z]+\/[^.:]+[.:]\s?/, "") // "projects/abc." prefix
        .replace(/ — using (a|the) default\.$/, ".")
        .replace(/^([\w.[\]]+): missing\.$/, "$1 is required."),
    ),
  );
  return { value, errors };
}
