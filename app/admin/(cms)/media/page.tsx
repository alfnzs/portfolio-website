import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/media-library";
import { PageHeader } from "@/components/admin/page-header";
import { getProfileForEdit, listCollection } from "@/lib/admin/data";
import { findUsages } from "@/lib/admin/usage";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  await requireAdmin();
  const [media, profile, projects, certifications] = await Promise.all([
    listCollection("media"),
    getProfileForEdit(),
    listCollection("projects"),
    listCollection("certifications"),
  ]);
  const content = { profile, projects: projects.items, certifications: certifications.items };
  return (
    <>
      <PageHeader
        title="Media"
        description="Images and PDFs stored in Vercel Blob. Choose them from any image field, or copy a file's URL."
      />
      <MediaLibrary
        uploadsReady={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
        items={media.items.map((m) => ({ ...m, usages: findUsages(m.url, content) }))}
      />
    </>
  );
}
