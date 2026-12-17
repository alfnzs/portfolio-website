import type { Metadata } from "next";
import Link from "next/link";
import { getCertifications, getExperience, getProfile } from "@/lib/content";
import { btn } from "@/lib/ui";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { ContactCta } from "@/components/site/contact-cta";
import { CertificationList, EducationList } from "@/components/site/credentials";
import { Picture, Section, SectionHeading } from "@/components/site/primitives";

export const metadata: Metadata = {
  title: "About",
  description:
    "How a background in front-end, API, and database development shapes the way Alfina Zahra Salsabila approaches software testing.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const [profile, experience, certifications] = await Promise.all([
    getProfile(),
    getExperience(),
    getCertifications(),
  ]);
  const education = experience.filter((e) => e.type === "education");

  return (
    <>
      {/* Professional story */}
      <Section className="pt-14 md:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr] md:gap-16">
          <div>
            <SectionHeading as="h1" eyebrow="About" title="A tester who has also built the thing" />
            <div className="prose-body space-y-5">
              {profile.bio.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/projects?category=qa" className={btn.primary}>
                View QA work <ArrowRightIcon />
              </Link>
              <Link href="/resume" className={btn.secondary}>
                Resume
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-xs md:mx-0 md:max-w-none md:pt-24">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-elevated">
              <Picture image={profile.photo} sizes="(min-width: 768px) 35vw, 80vw" />
            </div>
            <figcaption className="mt-4 text-sm text-subtle">
              {profile.location} · {profile.availability}
            </figcaption>
          </figure>
        </div>
      </Section>

      {/* Why development experience supports QA */}
      <Section labelledBy="why-dev-heading" className="border-t border-line">
        <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
          <SectionHeading
            id="why-dev-heading"
            eyebrow="Background"
            title="Why my development experience makes me a better tester"
          />
          <ul className="grid gap-px self-start overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line">
            {profile.whyDevSupportsQa.map((item) => (
              <li key={item} className="flex gap-3 bg-bg p-5 text-[0.95rem] leading-relaxed text-fg/90">
                <CheckIcon className="mt-1 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Work style */}
      <Section labelledBy="work-style-heading" className="border-t border-line">
        <SectionHeading id="work-style-heading" eyebrow="Work style" title="How I work" />
        <ol className="grid gap-8 md:grid-cols-3">
          {profile.workStyle.map((item, i) => (
            <li key={item} className="border-t border-line pt-5">
              <span className="label-mono">Step {String(i + 1).padStart(2, "0")}</span>
              <p className="mt-3 leading-relaxed text-fg/90">{item}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Education & certification */}
      <Section className="border-t border-line">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="label-mono mb-6">
              Education
            </h2>
            <EducationList items={education} />
          </div>
          <div>
            <h2 className="label-mono mb-6">Certification</h2>
            <CertificationList items={certifications} />
          </div>
        </div>
      </Section>

      <ContactCta />
    </>
  );
}
