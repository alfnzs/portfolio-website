import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getCertifications, getExperience, getProfile, getSkillGroups } from "@/lib/content";
import { formatMonth } from "@/lib/format";
import { btn } from "@/lib/ui";
import { CheckIcon, DownloadIcon } from "@/components/icons";
import { CertificationList, EducationList } from "@/components/site/credentials";
import { Section, SectionHeading } from "@/components/site/primitives";
import { Timeline } from "@/components/site/timeline";
import { TrackedLink } from "@/components/site/tracked";

export const metadata: Metadata = {
  title: "Resume",
  description:
    "Resume summary of Alfina Zahra Salsabila — QA / Software Test Engineer. Experience, education, certification, and skills, with a downloadable CV.",
  alternates: { canonical: "/resume" },
};

export default async function ResumePage() {
  const [profile, experience, certifications, skillGroups] = await Promise.all([
    getProfile(),
    getExperience(),
    getCertifications(),
    getSkillGroups(),
  ]);
  const work = experience.filter((e) => e.type !== "education");
  const education = experience.filter((e) => e.type === "education");

  return (
    <Section className="pt-14 md:pt-20">
      <SectionHeading
        as="h1"
        eyebrow="Resume"
        title={profile.headline}
        description={profile.supportingMessage}
        action={
          <div className="flex flex-col items-start gap-2 md:items-end">
            <TrackedLink event="cv_download" href={profile.cvUrl} download className={btn.primary}>
              <DownloadIcon /> Download CV
            </TrackedLink>
            {profile.cvUpdated && <span className="label-mono">PDF · updated {formatMonth(profile.cvUpdated)}</span>}
          </div>
        }
      />

      <div className="border-t border-line">
        <ResumeBlock id="resume-experience" title="Experience">
          <Timeline items={work} />
        </ResumeBlock>
        <ResumeBlock id="resume-education" title="Education">
          <EducationList items={education} />
        </ResumeBlock>
        <ResumeBlock id="resume-certification" title="Certification">
          <CertificationList items={certifications} />
        </ResumeBlock>
        <ResumeBlock id="resume-skills" title="Skills">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {skillGroups.map((g) => (
              <div key={g.id}>
                <h3 className="font-semibold tracking-tight">{g.title}</h3>
                <ul className="mt-3 space-y-1.5">
                  {g.skills.map((s) => (
                    <li key={s.id} className="flex items-start gap-2 text-sm text-muted">
                      <CheckIcon className="mt-0.5 shrink-0 text-accent" />
                      {s.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </ResumeBlock>
      </div>
    </Section>
  );
}

/** One résumé area: muted label column on desktop, content on the right. */
function ResumeBlock({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 border-b border-line py-10 md:grid-cols-[200px_1fr] md:gap-12 md:py-12"
    >
      <h2 id={id} className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
