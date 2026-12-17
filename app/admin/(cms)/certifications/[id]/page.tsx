import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { CertificationEditor } from "@/components/admin/simple-editors";
import { getCertification } from "@/lib/admin/data";
import { emptyCertification } from "@/lib/admin/templates";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit certification" };

export default async function CertificationPage({ params }: PageProps<"/admin/certifications/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const item = isNew ? emptyCertification() : await getCertification(id);
  if (!item) notFound();
  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/admin/certifications" className="inline-flex min-h-6 items-center hover:text-fg">
            ← Certifications
          </Link>
        }
        title={isNew ? "New certification" : item.title}
      />
      <FreshOnVisit>
        <CertificationEditor key={item.id || "new"} item={item} />
      </FreshOnVisit>
    </>
  );
}
