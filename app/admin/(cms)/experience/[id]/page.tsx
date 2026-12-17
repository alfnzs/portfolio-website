import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { ExperienceEditor } from "@/components/admin/simple-editors";
import { getExperienceItem } from "@/lib/admin/data";
import { emptyExperience } from "@/lib/admin/templates";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit experience" };

export default async function ExperienceItemPage({ params }: PageProps<"/admin/experience/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const item = isNew ? emptyExperience() : await getExperienceItem(id);
  if (!item) notFound();
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/experience" className="inline-flex min-h-6 items-center hover:text-fg">
            ← Experience
          </Link>
        }
        title={isNew ? "New entry" : item.role || item.organization}
      />
      <FreshOnVisit>
        <ExperienceEditor key={item.id || "new"} item={item} />
      </FreshOnVisit>
    </>
  );
}
