import type { Project } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-02" → "Feb 2025". Pure string formatting — no current-time access. */
export function formatMonth(value?: string): string {
  if (!value) return "";
  const [y = "", m] = value.split("-");
  const month = MONTHS[Number(m) - 1];
  return month ? `${month} ${y}` : y;
}

export function formatRange(start?: string, end?: string, override?: string): string {
  if (override) return override;
  if (!start) return "";
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}

export function yearOf(value?: string): string {
  return value ? value.slice(0, 4) : "";
}

/** QA / Testing before Web Development, then by display order. */
export function sortProjects<T extends Pick<Project, "category" | "order">>(projects: T[]): T[] {
  const rank = (c: string) => (c === "qa" ? 0 : 1);
  return [...projects].sort((a, b) => rank(a.category) - rank(b.category) || a.order - b.order);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Pass to <ProtectedEmail reversed=…> so the plain address isn't in the HTML. */
export const reverseEmail = (email: string) => email.split("").reverse().join("");

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
