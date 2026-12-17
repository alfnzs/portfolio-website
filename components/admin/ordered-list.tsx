"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { reorder } from "@/lib/admin/actions";
import { IconButton } from "./fields";
import { ActionStatus, useAction } from "./ui";

export type ListRow = { id: string; title: string; meta?: string; badge?: ReactNode; href: string };

/**
 * A list of documents with move up/down. Each move is saved right away and
 * shown optimistically; on failure the previous order comes back.
 */
export function OrderedList({
  collection,
  rows: initial,
  empty,
}: {
  collection: "projects" | "skillGroups" | "experience" | "certifications";
  rows: ListRow[];
  empty: string;
}) {
  const [rows, setRows] = useState(initial);
  const action = useAction();

  function move(from: number, to: number) {
    if (to < 0 || to >= rows.length) return;
    const previous = rows;
    const next = [...rows];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row as ListRow);
    setRows(next);
    action.run(() => reorder(collection, next.map((r) => r.id)), {
      success: "Order saved.",
      onError: () => setRows(previous), // errors are shown by ActionStatus
    });
  }

  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;

  return (
    <div className="space-y-3">
      <ol className="divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line">
        {rows.map((row, i) => (
          <li key={row.id} className="flex items-center gap-3 px-4 py-3">
            <span className="label-mono w-6 shrink-0">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0 flex-1">
              <Link href={row.href} className="inline-flex min-h-6 items-center font-medium hover:underline hover:underline-offset-4">
                {row.title}
              </Link>
              {row.meta && <p className="truncate text-xs text-subtle">{row.meta}</p>}
            </div>
            {row.badge}
            <div className="flex shrink-0">
              <IconButton label={`Move “${row.title}” up`} disabled={i === 0 || action.pending} onClick={() => move(i, i - 1)}>
                ↑
              </IconButton>
              <IconButton
                label={`Move “${row.title}” down`}
                disabled={i === rows.length - 1 || action.pending}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </IconButton>
            </div>
          </li>
        ))}
      </ol>
      <ActionStatus errors={action.errors} message={action.pending ? "Saving order…" : action.message} />
    </div>
  );
}
