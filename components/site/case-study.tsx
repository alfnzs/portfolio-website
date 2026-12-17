import Link from "next/link";
import type { ReactNode } from "react";
import { formatRange } from "@/lib/format";
import type { Project, QAArtifact, QAArtifactType } from "@/lib/types";
import { textLink } from "@/lib/ui";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  LockIcon,
} from "@/components/icons";
import { CategoryTag, Chip, Picture } from "./primitives";

type Neighbor = Pick<Project, "slug" | "title"> | null;

const ARTIFACT_LABEL: Record<QAArtifactType, string> = {
  scenario: "Test scenario",
  "test-case": "Test case",
  defect: "Defect report",
  checklist: "Checklist",
  link: "Reference",
};

/**
 * Project case study (PRD §8). Shared by the public project page and the
 * admin preview. Sections render only when they have content; numbering
 * follows what's shown. Confidential projects show a high-level summary
 * only — no artifacts or gallery, regardless of what's stored.
 */
export function CaseStudy({
  project,
  prev = null,
  next = null,
}: {
  project: Project;
  prev?: Neighbor;
  next?: Neighbor;
}) {
  const isQa = project.category === "qa";
  const artifacts = project.confidential
    ? []
    : [...project.qaArtifacts].filter((a) => a.sanitized).sort((a, b) => a.order - b.order);
  const gallery = project.confidential ? [] : project.gallery;

  const sections: { key: string; title: string; body: ReactNode }[] = [];
  const add = (key: string, title: string, body: ReactNode, when: unknown) => {
    if (when) sections.push({ key, title, body });
  };

  add("context", isQa ? "Context and user problem" : "Context", <Prose text={project.context} />, project.context);
  add(
    "scope",
    isQa ? "Features and flows in scope" : "What I built",
    <CheckList items={project.scope} />,
    project.scope.length,
  );
  add("approach", isQa ? "Testing approach" : "Approach", <Prose text={project.approach} />, project.approach);
  add("automation", "Automation", project.automation && <AutomationDetails {...project.automation} />, project.automation?.tool);
  add(
    "artifacts",
    "Test scenarios and findings",
    <div className="grid gap-4">
      <p className="text-sm text-subtle">Examples are sanitized; names, data, and environments are removed.</p>
      {artifacts.map((a) => (
        <ArtifactCard key={a.id} artifact={a} />
      ))}
    </div>,
    artifacts.length,
  );
  add("verification", "Fix verification", <Prose text={project.verification} />, project.verification);
  add("qa-relevance", "How this informs my testing", <Prose text={project.qaRelevance} />, project.qaRelevance);
  add("outcome", "Outcome", <Prose text={project.outcome} />, project.outcome);
  add("learnings", "What I learned", <Prose text={project.learnings} />, project.learnings);

  const meta: [string, ReactNode][] = [
    ["Role", project.role],
    ...(project.organization ? [["Organization", project.organization] as [string, ReactNode]] : []),
    ...(project.teamSize ? [["Team", `${project.teamSize} people`] as [string, ReactNode]] : []),
    ["Dates", formatRange(project.startDate, project.endDate, project.dateLabel)],
  ];

  return (
    <article className="container-page pt-10 pb-20 md:pt-14">
      <Link href="/projects" className="inline-flex min-h-6 items-center gap-2 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeftIcon /> All projects
      </Link>

      {/* Overview */}
      <header className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          <CategoryTag category={project.category} />
          <h1 className="mt-5 text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.06] tracking-tight text-balance">
            {project.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{project.summary}</p>
        </div>
        <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-5 border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-1 lg:pl-8">
          {meta.map(([label, value]) => (
            <div key={label}>
              <dt className="label-mono">{label}</dt>
              <dd className="mt-1 text-sm text-fg">{value}</dd>
            </div>
          ))}
          {project.technologies.length > 0 && (
            <div className="col-span-2">
              <dt className="label-mono">Tools</dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {project.technologies.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </header>

      {project.confidential && (
        <aside className="mt-10 flex gap-3 rounded-[var(--radius-lg)] border border-line bg-panel p-5 text-sm text-muted">
          <LockIcon className="mt-0.5 shrink-0 text-fg" />
          <p>
            <span className="font-semibold text-fg">Confidential work.</span> This is a high-level summary approved
            for public sharing. Product features, test code, environments, test accounts, and defects are not shown.
          </p>
        </aside>
      )}

      <figure className="relative mt-12 aspect-[16/9] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-elevated">
        <Picture image={project.cover} sizes="(min-width: 1280px) 1152px, 100vw" priority />
      </figure>
      {project.cover.caption && (
        <p className="mt-3 text-sm text-subtle">{project.cover.caption}</p>
      )}

      {/* Numbered sections */}
      <div className="mt-16 md:mt-20">
        {sections.map((s, i) => (
          <section
            key={s.key}
            aria-labelledby={`cs-${s.key}`}
            className="grid gap-4 border-t border-line py-10 md:grid-cols-[260px_1fr] md:gap-12 md:py-12"
          >
            <div>
              <p className="label-mono">{String(i + 1).padStart(2, "0")}</p>
              <h2 id={`cs-${s.key}`} className="mt-2 text-xl font-semibold tracking-tight">
                {s.title}
              </h2>
            </div>
            <div className="min-w-0">{s.body}</div>
          </section>
        ))}
      </div>

      {gallery.length > 0 && (
        <section aria-labelledby="cs-gallery" className="border-t border-line py-12">
          <h2 id="cs-gallery" className="mb-8 text-xl font-semibold tracking-tight">
            Screens
          </h2>
          <div className="grid gap-8 md:grid-cols-2">
            {gallery.map((img) => (
              <figure key={img.url}>
                <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-elevated">
                  <Picture image={img} sizes="(min-width: 768px) 50vw, 100vw" />
                </div>
                {img.caption && <figcaption className="mt-3 text-sm text-subtle">{img.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {project.links.length > 0 && (
        <section aria-labelledby="cs-links" className="border-t border-line py-10">
          <h2 id="cs-links" className="label-mono mb-4">
            Links
          </h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            {project.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className={`${textLink} inline-flex items-center gap-1.5 text-sm`}>
                  {l.label} <ArrowUpRightIcon />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(prev || next) && (
        <nav aria-label="More projects" className="mt-6 grid gap-4 border-t border-line pt-10 sm:grid-cols-2">
          {prev ? <NeighborLink project={prev} direction="prev" /> : <span />}
          {next && <NeighborLink project={next} direction="next" />}
        </nav>
      )}
    </article>
  );
}

function Prose({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="prose-body space-y-4">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>{para}</p>
      ))}
    </div>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-[0.95rem] text-fg/90">
          <CheckIcon className="mt-1 shrink-0 text-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function AutomationDetails(a: NonNullable<Project["automation"]>) {
  const rows: [string, string][] = [
    ["Tool", a.tool],
    ["Workflow automated", a.workflow],
    ["What it verifies", a.verifies],
    ["How it complements manual testing", a.complement],
  ];
  return (
    <dl className="divide-y divide-line rounded-[var(--radius-lg)] border border-line">
      {rows
        .filter(([, v]) => v)
        .map(([label, value]) => (
          <div key={label} className="grid gap-1 p-4 sm:grid-cols-[200px_1fr] sm:gap-6 sm:p-5">
            <dt className="label-mono pt-0.5">{label}</dt>
            <dd className="text-sm leading-relaxed text-muted">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function ArtifactCard({ artifact: a }: { artifact: QAArtifact }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-panel p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="label-mono">{ARTIFACT_LABEL[a.type]}</span>
        {a.severity && (
          <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-muted">
            Severity: {a.severity}
          </span>
        )}
      </div>
      <h3 className="mt-2 font-semibold tracking-tight">{a.title}</h3>
      {a.description && <p className="mt-1 text-sm text-muted">{a.description}</p>}

      {a.steps.length > 0 && (
        <div className="mt-5">
          <p className="label-mono mb-2">{a.type === "defect" ? "Steps to reproduce" : "Steps"}</p>
          <ol className="space-y-2">
            {a.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-fg/90">
                <span className="mt-px w-5 shrink-0 font-mono text-xs text-subtle">{i + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {(a.expected || a.actual) && (
        <dl className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
          {a.expected && (
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                <CheckIcon width={14} height={14} /> Expected
              </dt>
              <dd className="mt-1 text-sm text-muted">{a.expected}</dd>
            </div>
          )}
          {a.actual && (
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-pink">
                <CloseIcon width={14} height={14} /> Actual
              </dt>
              <dd className="mt-1 text-sm text-muted">{a.actual}</dd>
            </div>
          )}
        </dl>
      )}

      {(a.link || a.attachmentUrl) && (
        <p className="mt-5 flex flex-wrap gap-6 text-sm">
          {a.link && (
            <a href={a.link} target="_blank" rel="noopener noreferrer" className={`${textLink} inline-flex items-center gap-1.5`}>
              Open reference <ArrowUpRightIcon />
            </a>
          )}
          {a.attachmentUrl && (
            <a href={a.attachmentUrl} target="_blank" rel="noopener noreferrer" className={`${textLink} inline-flex items-center gap-1.5`}>
              View attachment <ArrowUpRightIcon />
            </a>
          )}
        </p>
      )}
    </div>
  );
}

function NeighborLink({ project, direction }: { project: NonNullable<Neighbor>; direction: "prev" | "next" }) {
  const isNext = direction === "next";
  return (
    <Link
      href={`/projects/${project.slug}`}
      className={`group rounded-[var(--radius-lg)] border border-line p-5 transition-colors duration-150 hover:border-muted/60 ${
        isNext ? "sm:text-right" : ""
      }`}
    >
      <span className={`label-mono inline-flex items-center gap-1.5 ${isNext ? "sm:flex-row-reverse" : ""}`}>
        {isNext ? <ArrowRightIcon width={13} height={13} /> : <ArrowLeftIcon width={13} height={13} />}
        {isNext ? "Next project" : "Previous project"}
      </span>
      <span className="mt-2 block font-semibold tracking-tight group-hover:text-accent">{project.title}</span>
    </Link>
  );
}
