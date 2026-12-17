import Link from "next/link";
import { formatRange, yearOf } from "@/lib/format";
import type { Project } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon } from "@/components/icons";
import { CategoryTag, Picture } from "./primitives";

type CardProject = Pick<
  Project,
  "slug" | "title" | "category" | "summary" | "role" | "startDate" | "endDate" | "dateLabel" | "cover" | "highlights" | "organization"
>;

/** Featured card: large image, then category · year, title, role, proof points. */
export function ProjectCard({ project, priority }: { project: CardProject; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-elevated">
        <Picture
          image={project.cover}
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          priority={priority}
          className="transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <CategoryTag category={project.category} />
        <span className="label-mono">{formatRange(project.startDate, project.endDate, project.dateLabel)}</span>
      </div>
      <h3 className="mt-3 text-lg font-semibold tracking-tight">
        <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {project.title}
        </Link>
        <ArrowUpRightIcon className="ml-1.5 inline -translate-y-px text-subtle transition-colors group-hover:text-accent" />
      </h3>
      <p className="mt-1 text-sm text-subtle">
        {project.role}
        {project.organization ? ` · ${project.organization}` : ""}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted">{project.summary}</p>
      {project.highlights.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {project.highlights.slice(0, 3).map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-fg/90">
              <CheckIcon className="mt-0.5 shrink-0 text-accent" />
              {h}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/** Compact card for supporting Web Development work — visually secondary. */
export function CompactProjectCard({ project }: { project: CardProject & { technologies?: string[] } }) {
  return (
    <article className="group relative flex gap-4 rounded-[var(--radius-lg)] border border-line p-4 transition-colors duration-150 hover:border-muted/60 hover:bg-white/[0.02]">
      <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-elevated sm:w-32">
        <Picture image={project.cover} sizes="128px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="label-mono">{yearOf(project.startDate)}</p>
        <h3 className="mt-1 font-semibold tracking-tight">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{project.summary}</p>
      </div>
    </article>
  );
}
