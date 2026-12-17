import Link from "next/link";
import type { Metadata } from "next";
import { OrderedList } from "@/components/admin/ordered-list";
import { PageHeader, StatusBadge } from "@/components/admin/page-header";
import { listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";
import { formatRange } from "@/lib/format";
import { CATEGORY_LABEL, type Project } from "@/lib/types";
import { btn } from "@/lib/ui";

export const metadata: Metadata = { title: "Projects" };

const row = (p: Project) => ({
  id: p.id,
  title: p.title,
  meta: [p.role, formatRange(p.startDate, p.endDate, p.dateLabel), p.featured ? "Featured" : "", p.confidential ? "Confidential" : ""]
    .filter(Boolean)
    .join(" · "),
  badge: <StatusBadge status={p.status} />,
  href: `/admin/projects/${p.id}`,
});

export default async function ProjectsPage() {
  await requireAdmin();
  const { items } = await listCollection("projects");
  const qa = items.filter((p) => p.category === "qa");
  const web = items.filter((p) => p.category === "web");

  return (
    <>
      <PageHeader
        title="Projects"
        description="QA / Testing projects always appear before Web Development on the site. Use the arrows to set the order within each list."
        actions={
          <Link href="/admin/projects/new" className={btn.primary}>
            New project
          </Link>
        }
      />
      <div className="space-y-10">
        <section aria-labelledby="qa-list" className="space-y-3">
          <h2 id="qa-list" className="text-base font-semibold tracking-tight">
            {CATEGORY_LABEL.qa}
          </h2>
          <OrderedList collection="projects" rows={qa.map(row)} empty="No QA projects yet." />
        </section>
        <section aria-labelledby="web-list" className="space-y-3">
          <h2 id="web-list" className="text-base font-semibold tracking-tight">
            {CATEGORY_LABEL.web}
          </h2>
          <OrderedList collection="projects" rows={web.map(row)} empty="No web projects yet." />
        </section>
      </div>
    </>
  );
}
