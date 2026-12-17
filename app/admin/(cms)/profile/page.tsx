import type { Metadata } from "next";
import { FreshOnVisit } from "@/components/admin/fresh-on-visit";
import { PageHeader } from "@/components/admin/page-header";
import { ProfileEditor } from "@/components/admin/profile-editor";
import { getProfileForEdit, listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Profile & site" };

export default async function ProfilePage() {
  await requireAdmin();
  const [profile, { items: media }] = await Promise.all([getProfileForEdit(), listCollection("media")]);
  return (
    <>
      <PageHeader title="Profile & site" description="Text and links used across every page, plus your CV and search defaults." />
      <FreshOnVisit>
        <ProfileEditor profile={profile} media={media} />
      </FreshOnVisit>
    </>
  );
}
