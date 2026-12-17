import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectEditor } from "@/components/admin/project-editor";
import { listCollection } from "@/lib/admin/data";
import { emptyProject } from "@/lib/admin/templates";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin();
  const { items: media } = await listCollection("media");
  return (
    <>
      <PageHeader eyebrow="Projects" title="New project" description="New projects start as drafts. Nothing is public until you publish." />
      <FreshOnVisit>
        <ProjectEditor key="new" project={emptyProject()} media={media} />
      </FreshOnVisit>
    </>
  );
}
