import Link from "next/link";
import type { Metadata } from "next";
import { OrderedList } from "@/components/admin/ordered-list";
import { PageHeader } from "@/components/admin/page-header";
import { listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";
import { formatRange } from "@/lib/format";
import { EXPERIENCE_TYPE_LABEL } from "@/lib/types";
import { btn } from "@/lib/ui";

export const metadata: Metadata = { title: "Experience" };

export default async function ExperiencePage() {
  await requireAdmin();
  const { items } = await listCollection("experience");
  return (
    <>
      <PageHeader
        title="Experience"
        description="Work, organization and teaching entries form the timeline; education entries appear under Education."
        actions={
          <Link href="/admin/experience/new" className={btn.primary}>
            New entry
          </Link>
        }
      />
      <OrderedList
        collection="experience"
        empty="No entries yet."
        rows={items.map((e) => ({
          id: e.id,
          title: e.role || e.organization,
          meta: [e.organization, EXPERIENCE_TYPE_LABEL[e.type], formatRange(e.startDate, e.endDate, e.dateLabel)]
            .filter(Boolean)
            .join(" · "),
          href: `/admin/experience/${e.id}`,
        }))}
      />
    </>
  );
}
