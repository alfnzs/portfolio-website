"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Project, ProjectCategory } from "@/lib/types";
import { CATEGORY_LABEL } from "@/lib/types";
import { cx } from "@/lib/ui";
import { CompactProjectCard, ProjectCard } from "./project-card";

export type BrowserProject = Pick<
  Project,
  | "id"
  | "slug"
  | "title"
  | "category"
  | "summary"
  | "role"
  | "organization"
  | "startDate"
  | "endDate"
  | "dateLabel"
  | "cover"
  | "highlights"
>;

type Filter = "all" | ProjectCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "qa", label: CATEGORY_LABEL.qa },
  { value: "web", label: CATEGORY_LABEL.web },
];

function parseFilter(value: string | null): Filter {
  return value === "qa" || value === "web" ? value : "all";
}

/** Reads the active filter from `?category=` and keeps it in the URL. */
export function ProjectBrowser({ projects }: { projects: BrowserProject[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filter = parseFilter(searchParams.get("category"));

  const select = (next: Filter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("category");
    else params.set("category", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return <ProjectList projects={projects} filter={filter} onSelect={select} />;
}

/**
 * Filter controls + grids. Rendered without `onSelect` as the server
 * fallback (before the URL is known), showing every project.
 */
export function ProjectList({
  projects,
  filter = "all",
  onSelect,
}: {
  projects: BrowserProject[];
  filter?: Filter;
  onSelect?: (filter: Filter) => void;
}) {
  // Projects arrive sorted QA first (PUB-03).
  const qa = projects.filter((p) => p.category === "qa");
  const web = projects.filter((p) => p.category === "web");
  const count: Record<Filter, number> = { all: projects.length, qa: qa.length, web: web.length };

  return (
    <>
      <div role="group" aria-label="Filter projects by category" className="mb-12 flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect?.(f.value)}
              className={cx(
                "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm transition-colors duration-150",
                active
                  ? "border-accent bg-accent text-accent-ink font-semibold"
                  : "border-line text-muted hover:border-muted hover:text-fg",
              )}
            >
              {f.label}
              <span className={cx("font-mono text-xs", active ? "text-accent-ink/70" : "text-subtle")}>
                {count[f.value]}
              </span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {count[filter]} {count[filter] === 1 ? "project" : "projects"}
      </p>

      {filter !== "web" && qa.length > 0 && (
        <section aria-labelledby="qa-projects-heading">
          <h2 id="qa-projects-heading" className={filter === "all" ? "label-mono mb-6" : "sr-only"}>
            {CATEGORY_LABEL.qa}
          </h2>
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {qa.map((p, i) => (
              <ProjectCard key={p.id} project={p} priority={i === 0} />
            ))}
          </div>
        </section>
      )}

      {filter !== "qa" && web.length > 0 && (
        <section
          aria-labelledby="web-projects-heading"
          className={cx(filter === "all" && qa.length > 0 && "mt-20 border-t border-line pt-12")}
        >
          <h2
            id="web-projects-heading"
            className={filter === "all" ? "label-mono mb-6" : "sr-only"}
          >
            {CATEGORY_LABEL.web} · supporting work
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {web.map((p) => (
              <CompactProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}

      {count[filter] === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-line p-8 text-center text-muted">
          No projects in this category yet.
        </p>
      )}
    </>
  );
}
