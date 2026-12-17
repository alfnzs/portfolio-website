import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublishedProjects } from "@/lib/content";
import { Section, SectionHeading } from "@/components/site/primitives";
import { ProjectBrowser, ProjectList, type BrowserProject } from "@/components/site/project-browser";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "QA and testing case studies — Android TV, Smart City, and SPASI — plus supporting web-development projects.",
  alternates: { canonical: "/projects" },
};

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();
  // Send only what the cards need to the client.
  const cards: BrowserProject[] = projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    summary: p.summary,
    role: p.role,
    organization: p.organization,
    startDate: p.startDate,
    endDate: p.endDate,
    dateLabel: p.dateLabel,
    cover: p.cover,
    highlights: p.highlights,
  }));

  return (
    <Section className="pt-14 md:pt-20">
      <SectionHeading
        as="h1"
        eyebrow="Projects"
        title="Testing work first, with the development projects behind it"
        description="QA / Testing case studies come first. Web Development projects are here as supporting evidence of how I understand the software I test."
      />
      {/* The filter reads ?category= from the URL, so it renders at request
          time. The fallback (all projects) is part of the static shell. */}
      <Suspense fallback={<ProjectList projects={cards} />}>
        <ProjectBrowser projects={cards} />
      </Suspense>
    </Section>
  );
}
