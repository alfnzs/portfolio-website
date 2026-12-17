import { formatMonth, formatRange } from "@/lib/format";
import type { Certification, Experience } from "@/lib/types";
import { textLink } from "@/lib/ui";
import { ArrowUpRightIcon } from "@/components/icons";

/** Education entries (Experience with type "education"). */
export function EducationList({ items }: { items: Experience[] }) {
  if (items.length === 0) return <p className="text-sm text-subtle">No education entries yet.</p>;
  return (
    <ul className="space-y-6">
      {items.map((e) => (
        <li key={e.id}>
          <h3 className="font-semibold tracking-tight">{e.role}</h3>
          <p className="mt-1 text-sm text-subtle">
            {e.organization} · {formatRange(e.startDate, e.endDate, e.dateLabel)}
          </p>
          {e.description && <p className="mt-2 text-sm leading-relaxed text-muted">{e.description}</p>}
        </li>
      ))}
    </ul>
  );
}

export function CertificationList({ items }: { items: Certification[] }) {
  if (items.length === 0) return <p className="text-sm text-subtle">No certifications yet.</p>;
  return (
    <ul className="space-y-6">
      {items.map((c) => (
        <li key={c.id}>
          <h3 className="font-semibold tracking-tight">{c.title}</h3>
          <p className="mt-1 text-sm text-subtle">
            {c.issuer} · Issued {formatMonth(c.issuedDate)}
            {c.expiryDate ? ` · Expires ${formatMonth(c.expiryDate)}` : ""}
          </p>
          {c.credentialUrl && (
            <a
              href={c.credentialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${textLink} mt-2 inline-flex items-center gap-1.5 text-sm text-muted`}
            >
              View credential <ArrowUpRightIcon />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
