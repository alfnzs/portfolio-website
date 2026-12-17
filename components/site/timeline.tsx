import { formatRange } from "@/lib/format";
import { EXPERIENCE_TYPE_LABEL, type Experience } from "@/lib/types";

/**
 * Experience timeline: dates in a muted column, role prominent, org muted.
 * Columns follow the width the timeline is given (container queries), not the
 * viewport, so it also fits inside the narrower Resume content column.
 */
export function Timeline({ items }: { items: Experience[] }) {
  return (
    <ol className="@container border-t border-line">
      {items.map((item) => (
        <li
          key={item.id}
          className="grid gap-2 border-b border-line py-6 @xl:grid-cols-[150px_1fr] @xl:gap-6 @3xl:grid-cols-[220px_1fr_auto] @3xl:gap-8"
        >
          <p className="label-mono pt-1">{formatRange(item.startDate, item.endDate, item.dateLabel)}</p>
          <div className="space-y-1.5">
            <h3 className="font-semibold tracking-tight">{item.role}</h3>
            <p className="text-sm text-subtle">
              {item.organization}
              {item.location ? ` · ${item.location}` : ""}
            </p>
            {item.description && (
              <p className="max-w-2xl pt-1 text-sm leading-relaxed text-muted">{item.description}</p>
            )}
            {item.highlights?.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 pt-1 text-sm text-muted marker:text-subtle">
                {item.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
          </div>
          <p className="hidden pt-1 @3xl:block">
            <span className="label-mono">{EXPERIENCE_TYPE_LABEL[item.type]}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
