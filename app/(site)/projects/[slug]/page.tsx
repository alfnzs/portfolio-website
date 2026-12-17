import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublishedProject, getPublishedProjects } from "@/lib/content";
import { CaseStudy } from "@/components/site/case-study";
import { TrackProjectView } from "@/components/site/tracked";

/**
 * Published projects are prerendered at build time. Projects published later
 * are rendered on their first visit and cached after that (ISR with Cache
 * Components). Drafts and archived projects show the not-found page.
 */
/**
 * Projects published after the build: make the first visit wait for a
 * complete, fresh render. Without this, the first visitor is served the
 * build-time fallback and can see "not found" for a just-published project.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  // Cache Components needs at least one param; the placeholder 404s.
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };

  const title = project.seo?.title || project.title;
  const description = project.seo?.description || project.summary;
  const isSvg = /\.svg($|\?)/i.test(project.cover.url);
  return {
    title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      // Social platforms don't render SVG previews, so skip placeholder covers.
      images: project.cover.url && !isSvg ? [{ url: project.cover.url, alt: project.cover.alt }] : undefined,
    },
  };
}

export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<CaseStudySkeleton />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}

async function ProjectContent({ params }: Pick<PageProps<"/projects/[slug]">, "params">) {
  const { slug } = await params;
  const projects = await getPublishedProjects();
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  if (!project) notFound();

  const pick = (i: number) => (projects[i] ? { slug: projects[i].slug, title: projects[i].title } : null);

  return (
    <>
      <TrackProjectView slug={project.slug} />
      <CaseStudy project={project} prev={pick(index - 1)} next={pick(index + 1)} />
    </>
  );
}

/** Static placeholder while an unlisted project streams in (no animation). */
function CaseStudySkeleton() {
  return (
    <div className="container-page pt-10 pb-20 md:pt-14" aria-busy="true" aria-label="Loading project">
      <div className="h-4 w-24 rounded bg-elevated" />
      <div className="mt-10 h-6 w-28 rounded-full bg-elevated" />
      <div className="mt-5 h-12 w-2/3 rounded bg-elevated" />
      <div className="mt-5 h-5 w-1/2 rounded bg-elevated" />
      <div className="mt-12 aspect-[16/9] rounded-[var(--radius-lg)] bg-elevated" />
    </div>
  );
}
