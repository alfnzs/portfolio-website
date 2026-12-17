import Link from "next/link";
import { getExperience, getProfile, getPublishedProjects, getSkillGroups } from "@/lib/content";
import { actionLink, btn } from "@/lib/ui";
import { ArrowRightIcon, CheckIcon, DownloadIcon } from "@/components/icons";
import { ContactCta } from "@/components/site/contact-cta";
import { Chip, Picture, Section, SectionHeading } from "@/components/site/primitives";
import { CompactProjectCard, ProjectCard } from "@/components/site/project-card";
import { Timeline } from "@/components/site/timeline";
import { TrackedLink } from "@/components/site/tracked";

export default async function HomePage() {
  const [profile, projects, skillGroups, experience] = await Promise.all([
    getProfile(),
    getPublishedProjects(),
    getSkillGroups(),
    getExperience(),
  ]);

  const qa = projects.filter((p) => p.category === "qa");
  const featuredQa = (qa.some((p) => p.featured) ? qa.filter((p) => p.featured) : qa).slice(0, 3);
  const web = projects.filter((p) => p.category === "web").slice(0, 4);
  const timeline = experience.filter((e) => e.type !== "education").slice(0, 4);

  return (
    <>
      {/* 1. Hero */}
      <section className="container-page grid gap-12 pt-14 pb-16 md:grid-cols-[1.35fr_1fr] md:items-center md:gap-16 md:pt-24 md:pb-24">
        <div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-semibold text-fg">{profile.name}</span>
            <span className="text-line" aria-hidden>/</span>
            <span className="text-muted">{profile.location}</span>
          </p>
          <h1 className="mt-6 text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-balance">
            <Headline text={profile.headline} highlight={profile.headlineHighlight} />
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted">{profile.positioning}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/projects?category=qa" className={btn.primary}>
              View QA work <ArrowRightIcon />
            </Link>
            <TrackedLink event="cv_download" href={profile.cvUrl} download className={btn.secondary}>
              <DownloadIcon /> Download CV
            </TrackedLink>
          </div>
        </div>

        <figure className="mx-auto w-full max-w-sm md:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-elevated">
            <Picture image={profile.photo} sizes="(min-width: 768px) 40vw, 90vw" priority />
          </div>
          {profile.currentStatus && (
            <figcaption className="mt-4 flex items-start gap-3 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
              <span className="text-muted">{profile.currentStatus}</span>
            </figcaption>
          )}
        </figure>
      </section>

      {/* 2. Evidence strip */}
      <section aria-label="Key evidence" className="border-y border-line bg-bg/60">
        <ul className="container-page grid grid-cols-2 md:grid-cols-4">
          {profile.evidence.map((item, i) => (
            <li
              key={item}
              className={`flex items-center gap-3 py-5 text-sm font-medium md:py-6 ${
                i % 2 === 1 ? "pl-4 md:pl-0" : ""
              } ${i > 0 ? "md:border-l md:border-line md:pl-6" : ""}`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-accent/40 text-accent">
                <CheckIcon width={13} height={13} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Featured QA experience */}
      <Section id="featured-qa" labelledBy="featured-qa-heading">
        <SectionHeading
          id="featured-qa-heading"
          eyebrow="Featured QA experience"
          title="Testing work, from Android TV to pre-launch web platforms"
          action={
            <Link href="/projects?category=qa" className={actionLink}>
              All QA projects
            </Link>
          }
        />
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          {featuredQa.map((p, i) => (
            <ProjectCard key={p.id} project={p} priority={i === 0} />
          ))}
        </div>
      </Section>

      {/* 4. How my technical background supports QA */}
      <Section id="skills-summary" labelledBy="skills-summary-heading" className="border-t border-line">
        <SectionHeading
          id="skills-summary-heading"
          eyebrow="Skills"
          title="How my technical background supports QA"
          description="Each skill group is here because it changes how I test — not as a list of logos."
          action={
            <Link href="/skills" className={actionLink}>
              Skills in detail
            </Link>
          }
        />
        <ol className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line md:grid-cols-2 lg:grid-cols-3">
          {skillGroups.map((g, i) => (
            <li key={g.id} className="flex flex-col bg-bg p-6 md:p-8">
              <span className="label-mono">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-lg font-semibold tracking-tight">{g.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{g.description}</p>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                {g.skills.map((s) => (
                  <Chip key={s.id}>{s.name}</Chip>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {/* 5. Supporting web-development projects */}
      {web.length > 0 && (
        <Section id="web-dev" labelledBy="web-dev-heading" className="border-t border-line">
          <SectionHeading
            id="web-dev-heading"
            eyebrow="Supporting work · Web Development"
            title="Projects that taught me how software is built"
            description="Building interfaces, APIs, and CRUD features is why I know where bugs tend to hide."
            action={
              <Link href="/projects?category=web" className={actionLink}>
                All web projects
              </Link>
            }
          />
          <div className="grid gap-4 md:grid-cols-2">
            {web.map((p) => (
              <CompactProjectCard key={p.id} project={p} />
            ))}
          </div>
        </Section>
      )}

      {/* 6. Experience timeline */}
      <Section id="experience" labelledBy="experience-heading" className="border-t border-line">
        <SectionHeading
          id="experience-heading"
          eyebrow="Experience"
          title="Where I've worked and learned"
          action={
            <Link href="/resume" className={actionLink}>
              Full resume
            </Link>
          }
        />
        <Timeline items={timeline} />
      </Section>

      {/* 7. Contact */}
      <ContactCta />
    </>
  );
}

/**
 * Hero headline from the profile. The `highlight` phrase gets the accent
 * underline; if it's empty or not found in the headline, no underline.
 */
function Headline({ text, highlight }: { text: string; highlight: string }) {
  const at = highlight ? text.indexOf(highlight) : -1;
  if (at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      {/* text-decoration (not an absolutely placed bar) so it wraps on narrow screens */}
      <span className="underline decoration-accent/90 decoration-[3px] underline-offset-[0.14em]">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  );
}
