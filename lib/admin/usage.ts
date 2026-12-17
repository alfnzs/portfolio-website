import "server-only";
import type { Certification, Project, SiteProfile } from "../types";

/**
 * Where a file URL is referenced in content. Used to stop deleting a file
 * that a page still shows, and to label media as "in use" / "unused".
 */
export function findUsages(
  url: string,
  content: { profile: SiteProfile; projects: Project[]; certifications: Certification[] },
): string[] {
  const out: string[] = [];
  const { profile, projects, certifications } = content;

  if (profile.photo.url === url) out.push("Profile photo");
  if (profile.cvUrl === url) out.push("Profile CV");
  if (profile.seo.ogImage === url) out.push("Profile social image");

  for (const p of projects) {
    const name = `Project “${p.title}”`;
    if (p.cover.url === url) out.push(`${name} cover`);
    if (p.gallery.some((g) => g.url === url)) out.push(`${name} gallery`);
    if (p.links.some((l) => l.url === url)) out.push(`${name} links`);
    for (const a of p.qaArtifacts) {
      if (a.attachmentUrl === url || a.link === url) out.push(`${name} artifact “${a.title}”`);
    }
  }
  for (const c of certifications) {
    if (c.credentialUrl === url) out.push(`Certification “${c.title}”`);
  }
  return out;
}
