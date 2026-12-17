import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CaseStudy } from "@/components/site/case-study";
import { getProject } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Preview" };

/**
 * Admin-only preview: the real case-study component rendered from the
 * stored document, whatever its status. Never cached or public.
 */
export default async function PreviewProjectPage({ params }: PageProps<"/admin/projects/[id]/preview">) {
  await requireAdmin();
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return (
    <div className="-mx-5 -my-8 md:-mx-10 md:-my-10">
      <p role="note" className="border-b border-accent/30 bg-accent/10 px-5 py-2.5 text-sm text-accent md:px-10">
        Preview of the saved version · status: <strong>{project.status}</strong>
        {project.status !== "published" && " · not visible to the public"}
      </p>
      <CaseStudy project={project} />
    </div>
  );
}
