/**
 * Cache tags for content. Plain module so Route Handlers, Server Actions and
 * scripts can share the list without importing the Firestore readers.
 */
export const CACHE_TAGS = {
  profile: "profile",
  projects: "projects",
  skills: "skills",
  experience: "experience",
  certifications: "certifications",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

export const ALL_CACHE_TAGS = Object.values(CACHE_TAGS) as CacheTag[];

export const isCacheTag = (value: unknown): value is CacheTag =>
  typeof value === "string" && (ALL_CACHE_TAGS as string[]).includes(value);
