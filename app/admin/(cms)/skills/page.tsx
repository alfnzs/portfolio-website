import Link from "next/link";
import type { Metadata } from "next";
import { OrderedList } from "@/components/admin/ordered-list";
import { PageHeader } from "@/components/admin/page-header";
import { listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";
import { btn } from "@/lib/ui";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage() {
  await requireAdmin();
  const { items } = await listCollection("skillGroups");
  return (
    <>
      <PageHeader
        title="Skills"
        description="Skill groups appear on the Skills, Home and Resume pages in this order. Groups with no visible skills are hidden."
        actions={
          <Link href="/admin/skills/new" className={btn.primary}>
            New group
          </Link>
        }
      />
      <OrderedList
        collection="skillGroups"
        empty="No skill groups yet."
        rows={items.map((g) => {
          const shown = g.skills.filter((s) => s.visible).length;
          return {
            id: g.id,
            title: g.title,
            meta: `${shown} shown${g.skills.length > shown ? ` · ${g.skills.length - shown} hidden` : ""} — ${g.skills
              .filter((s) => s.visible)
              .map((s) => s.name)
              .join(", ")}`,
            href: `/admin/skills/${g.id}`,
          };
        })}
      />
    </>
  );
}
