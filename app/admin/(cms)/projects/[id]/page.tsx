import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectEditor } from "@/components/admin/project-editor";
import { getProject, listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [project, { items: media }] = await Promise.all([getProject(id), listCollection("media")]);
  if (!project) notFound();

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/projects" className="inline-flex min-h-6 items-center hover:text-fg">
            ← Projects
          </Link>
        }
        title={project.title}
        description={project.status === "published" ? `Live at /projects/${project.slug}` : undefined}
      />
      <FreshOnVisit>
        <ProjectEditor key={project.id} project={project} media={media} />
      </FreshOnVisit>
    </>
  );
}
