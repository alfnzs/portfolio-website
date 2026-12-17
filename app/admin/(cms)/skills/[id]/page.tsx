import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { SkillGroupEditor } from "@/components/admin/skill-group-editor";
import { getSkillGroup, listCollection } from "@/lib/admin/data";
import { emptySkillGroup } from "@/lib/admin/templates";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit skill group" };

/** /admin/skills/new creates a group; any other id edits one. */
export default async function SkillGroupPage({ params }: PageProps<"/admin/skills/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const [group, { items: projects }] = await Promise.all([
    isNew ? emptySkillGroup() : getSkillGroup(id),
    listCollection("projects"),
  ]);
  if (!group) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/skills" className="inline-flex min-h-6 items-center hover:text-fg">
            ← Skills
          </Link>
        }
        title={isNew ? "New skill group" : group.title}
      />
      <FreshOnVisit>
        <SkillGroupEditor key={group.id || "new"} group={group} projects={projects.map((p) => ({ slug: p.slug, title: p.title }))} />
      </FreshOnVisit>
    </>
  );
}
