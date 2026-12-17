import Link from "next/link";
import type { Metadata } from "next";
import { OrderedList } from "@/components/admin/ordered-list";
import { PageHeader } from "@/components/admin/page-header";
import { listCollection } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth";
import { formatMonth } from "@/lib/format";
import { btn } from "@/lib/ui";

export const metadata: Metadata = { title: "Certifications" };

export default async function CertificationsPage() {
  await requireAdmin();
  const { items } = await listCollection("certifications");
  return (
    <>
      <PageHeader
        title="Certifications"
        actions={
          <Link href="/admin/certifications/new" className={btn.primary}>
            New certification
          </Link>
        }
      />
      <OrderedList
        collection="certifications"
        empty="No certifications yet."
        rows={items.map((c) => ({
          id: c.id,
          title: c.title,
          meta: [c.issuer, c.issuedDate && `Issued ${formatMonth(c.issuedDate)}`].filter(Boolean).join(" · "),
          href: `/admin/certifications/${c.id}`,
        }))}
      />
    </>
  );
}
