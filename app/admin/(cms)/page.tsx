import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { RefreshSiteButton } from "@/components/admin/refresh-button";
import { getProfileWithIssues, listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireAdmin();
  const [{ issues: profileIssues }, projects, skills, experience, certifications, media] = await Promise.all([
    getProfileWithIssues(),
    listCollection("projects"),
    listCollection("skillGroups"),
    listCollection("experience"),
    listCollection("certifications"),
    listCollection("media"),
  ]);

  const count = (status: string) => projects.items.filter((p) => p.status === status).length;
  const visibleSkills = skills.items.reduce((n, g) => n + g.skills.filter((s) => s.visible).length, 0);
  const totalSkills = skills.items.reduce((n, g) => n + g.skills.length, 0);
  const issues = [
    ...profileIssues,
    ...projects.issues,
    ...skills.issues,
    ...experience.issues,
    ...certifications.issues,
    ...media.issues,
  ];

  const cards = [
    {
      href: "/admin/projects",
      title: "Projects",
      value: count("published"),
      detail: `published · ${count("draft")} draft · ${count("archived")} archived`,
    },
    { href: "/admin/skills", title: "Skills", value: visibleSkills, detail: `shown of ${totalSkills} in ${skills.items.length} groups` },
    { href: "/admin/experience", title: "Experience", value: experience.items.length, detail: "timeline entries" },
    { href: "/admin/certifications", title: "Certifications", value: certifications.items.length, detail: "listed" },
    { href: "/admin/media", title: "Media", value: media.items.length, detail: "uploaded files" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description={`Signed in as ${user.email}.`} />

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className="block rounded-[var(--radius-lg)] border border-line p-5 transition-colors hover:border-muted"
            >
              <p className="label-mono">{c.title}</p>
              <p className="mt-2 text-3xl font-semibold tracking-tight">{c.value}</p>
              <p className="mt-1 text-sm text-muted">{c.detail}</p>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="health" className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 id="health" className="text-base font-semibold tracking-tight">
            Content checks
          </h2>
          {issues.length === 0 ? (
            <p className="mt-2 text-sm text-muted">✓ All content is valid.</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">
                These were fixed automatically on the public site, usually after editing in the Firebase Console. Open
                the item and save it to store the corrected version.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-danger">
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Publishing</h2>
            <p className="mt-2 mb-3 text-sm text-muted">
              Saving in this admin updates the site immediately. Use this after editing in the Firebase Console instead.
            </p>
            <RefreshSiteButton />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Setup</h2>
            <ul className="mt-2 space-y-1 text-sm">
              <li className={process.env.BLOB_READ_WRITE_TOKEN ? "text-muted" : "text-danger"}>
                {process.env.BLOB_READ_WRITE_TOKEN
                  ? "✓ File uploads are configured."
                  : "✕ File uploads aren't configured yet: add BLOB_READ_WRITE_TOKEN (see docs/VERCEL_SETUP.md)."}
              </li>
              <li className={process.env.NEXT_PUBLIC_SITE_URL ? "text-muted" : "text-danger"}>
                {process.env.NEXT_PUBLIC_SITE_URL
                  ? `✓ Site address: ${process.env.NEXT_PUBLIC_SITE_URL}`
                  : "✕ NEXT_PUBLIC_SITE_URL isn't set, so links in search results and previews use a placeholder."}
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
