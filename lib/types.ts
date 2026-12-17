/**
 * Content model for the portfolio. Mirrors PRD §11 (conceptual data model).
 *
 * Firestore layout:
 *   settings/profile        → SiteProfile (single document)
 *   skillGroups/{id}        → SkillGroup (skills embedded, ordered)
 *   projects/{id}           → Project (QA artifacts embedded, ordered)
 *   experience/{id}         → Experience
 *   certifications/{id}     → Certification
 *   media/{id}              → MediaItem (files themselves live in Vercel Blob, Phase 4)
 *
 * Everything is stored as plain JSON (dates as "YYYY-MM" strings) so it can
 * pass through `use cache` and Server → Client Component boundaries
 * unchanged. Documents read from Firestore are normalized by lib/validate.ts,
 * so hand-edited Console data can't crash a page.
 */

export type ImageRef = {
  url: string;
  alt: string;
  caption?: string;
};

export type LinkRef = {
  label: string;
  url: string;
};

export type SiteProfile = {
  name: string;
  headline: string; // "Quality Assurance / Software Test Engineer" — Home h1
  /** Part of `headline` to underline in the hero. Ignored if not found in it. */
  headlineHighlight: string;
  /** One line under the hero photo, e.g. "Currently Test Engineer Intern at …". */
  currentStatus: string;
  positioning: string; // hero supporting copy
  supportingMessage: string;
  bio: string[]; // paragraphs for About
  whyDevSupportsQa: string[]; // About: why development experience supports QA
  workStyle: string[];
  photo: ImageRef;
  location: string;
  availability: string;
  email: string;
  linkedin: string;
  github: string;
  cvUrl: string;
  cvUpdated?: string;
  evidence: string[]; // home-page evidence strip
  footerText: string;
  seo: {
    title: string;
    description: string;
    ogImage?: string;
  };
  updatedAt?: string;
};

export type Skill = {
  id: string;
  name: string;
  usage: string; // what the skill is used for in Alfina's work
  appliedProjectSlug?: string;
  appliedContext: string; // project / role where it was applied
  value: string; // outcome, learning, or testing value
  experienceLabel: string; // honest label — never a percentage
  visible: boolean; // hide until a real example can be discussed (PRD §6.2 *)
  order: number;
};

export type SkillGroup = {
  id: string;
  title: string;
  description: string;
  skills: Skill[];
  order: number;
  updatedAt?: string;
};

export type ProjectCategory = "qa" | "web";
export type ProjectStatus = "draft" | "published" | "archived";

export type QAArtifactType = "scenario" | "test-case" | "defect" | "checklist" | "link";

export type QAArtifact = {
  id: string;
  type: QAArtifactType;
  title: string;
  description: string;
  steps: string[];
  expected?: string;
  actual?: string;
  severity?: "low" | "medium" | "high" | "critical";
  attachmentUrl?: string;
  link?: string;
  /** Must be true before the artifact is ever rendered publicly. */
  sanitized: boolean;
  order: number;
};

export type Project = {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  order: number;
  /** Confidential work (e.g. Vidio): render a high-level summary only. */
  confidential: boolean;

  summary: string;
  role: string;
  organization?: string;
  teamSize?: number;
  startDate: string; // YYYY-MM
  endDate?: string; // YYYY-MM, empty = present
  dateLabel?: string; // optional override, e.g. "2026 – 9 Feb 2027"
  technologies: string[];
  highlights: string[]; // short proof points for cards
  cover: ImageRef;
  gallery: ImageRef[];
  links: LinkRef[];

  // Case study sections
  context: string; // project context and user problem
  scope: string[]; // features / flows in scope (or what I built)
  approach: string; // testing approach / build approach
  automation?: {
    tool: string;
    workflow: string;
    verifies: string;
    complement: string;
  };
  verification?: string; // fix verification / regression work
  qaRelevance?: string; // web projects: how this informs testing
  outcome: string;
  learnings: string;

  qaArtifacts: QAArtifact[];

  seo?: { title?: string; description?: string };
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
};

export type ExperienceType = "work" | "organization" | "teaching" | "education";

export type Experience = {
  id: string;
  organization: string;
  role: string;
  type: ExperienceType;
  location?: string;
  startDate: string; // YYYY-MM
  endDate?: string; // YYYY-MM, empty = present
  dateLabel?: string;
  description: string;
  highlights: string[];
  order: number;
  updatedAt?: string;
};

export type Certification = {
  id: string;
  title: string;
  issuer: string;
  issuedDate: string; // YYYY-MM
  expiryDate?: string;
  credentialUrl?: string;
  order: number;
  updatedAt?: string;
};

export type MediaItem = {
  id: string;
  url: string;
  path: string; // Vercel Blob pathname, empty for external URLs
  fileName: string;
  contentType: string;
  size: number;
  alt: string;
  caption?: string;
  attribution?: string;
  createdAt: string;
};

export const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  qa: "QA / Testing",
  web: "Web Development",
};

export const EXPERIENCE_TYPE_LABEL: Record<ExperienceType, string> = {
  work: "Work",
  organization: "Organization",
  teaching: "Teaching",
  education: "Education",
};
