import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getPublishedProjects, getSkillGroups } from "@/lib/content";
import { textLink } from "@/lib/ui";
import type { Skill } from "@/lib/types";
import { ChevronIcon } from "@/components/icons";
import { Section, SectionHeading } from "@/components/site/primitives";

export const metadata: Metadata = {
  title: "Skills",
  description:
    "Software testing, Maestro test automation, and the web, API, and workflow skills that support them — each explained with where it was applied.",
  alternates: { canonical: "/skills" },
};

export default async function SkillsPage() {
  const [groups, projects] = await Promise.all([getSkillGroups(), getPublishedProjects()]);
  // Only link to projects that are actually published.
  const projectTitles = new Map(projects.map((p) => [p.slug, p.title]));

  return (
    <Section className="pt-14 md:pt-20">
      <SectionHeading
        as="h1"
        eyebrow="Skills"
        title="What I use, where I used it, and why it matters for testing"
        description="No percentages or star ratings — each skill is described by what I've actually done with it. Open a skill for details."
      />

      <div className="border-t border-line">
        {groups.map((group, i) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-heading`}
            className="grid scroll-mt-20 gap-6 border-b border-line py-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12 md:py-14"
          >
            <div>
              <p className="label-mono">{String(i + 1).padStart(2, "0")}</p>
              <h2 id={`${group.id}-heading`} className="mt-2 text-xl font-semibold tracking-tight md:text-2xl">
                {group.title}
              </h2>
              <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-muted">{group.description}</p>
            </div>
            <ul className="divide-y divide-line self-start rounded-[var(--radius-lg)] border border-line">
              {group.skills.map((skill) => (
                <li key={skill.id}>
                  <SkillDetail skill={skill} projectTitle={skill.appliedProjectSlug ? projectTitles.get(skill.appliedProjectSlug) : undefined} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Section>
  );
}

function SkillDetail({ skill, projectTitle }: { skill: Skill; projectTitle?: string }) {
  const rows: [string, ReactNode][] = [
    ["Used for", skill.usage],
    [
      "Applied in",
      projectTitle && skill.appliedProjectSlug ? (
        <>
          <Link href={`/projects/${skill.appliedProjectSlug}`} className={textLink}>
            {projectTitle}
          </Link>
          {skill.appliedContext && skill.appliedContext !== projectTitle && (
            <span className="block pt-1 text-subtle">{skill.appliedContext}</span>
          )}
        </>
      ) : (
        skill.appliedContext
      ),
    ],
    ["Value", skill.value],
    ["Experience", skill.experienceLabel],
  ];

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02] [&::-webkit-details-marker]:hidden">
        <span className="font-medium">{skill.name}</span>
        <span className="flex items-center gap-3">
          <span className="hidden text-right text-xs text-subtle sm:inline">{skill.experienceLabel}</span>
          <ChevronIcon className="shrink-0 text-subtle transition-transform duration-150 group-open:rotate-180" />
        </span>
      </summary>
      <dl className="grid gap-4 px-5 pt-1 pb-5">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="grid gap-1 sm:grid-cols-[110px_1fr] sm:gap-4">
              <dt className="label-mono pt-0.5">{label}</dt>
              <dd className="text-sm leading-relaxed text-muted">{value}</dd>
            </div>
          ))}
      </dl>
    </details>
  );
}
