import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getProfile } from "@/lib/content";
import { reverseEmail } from "@/lib/format";
import { DownloadIcon, GitHubIcon, LinkedInIcon, MailIcon } from "@/components/icons";
import { ProtectedEmail } from "@/components/site/protected-email";
import { Section, SectionHeading } from "@/components/site/primitives";
import { TrackedLink } from "@/components/site/tracked";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Alfina Zahra Salsabila by email or LinkedIn, or see her work on GitHub.",
  alternates: { canonical: "/contact" },
};

/** Email + LinkedIn + GitHub only — no contact form in release 1 (PRD §17.3). */
export default async function ContactPage() {
  const profile = await getProfile();
  const valueClass = "text-base font-medium text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-accent break-all";

  return (
    <Section className="pt-14 md:pt-20">
      <div className="grid gap-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div>
          <SectionHeading
            as="h1"
            eyebrow="Contact"
            title="Let's talk about testing"
            description="Email is the quickest way to reach me. You can also find me on LinkedIn, or see my code on GitHub."
          />
          <p className="flex items-start gap-3 text-sm text-muted">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
            <span>
              {profile.availability}
              <span className="block text-subtle">{profile.location}</span>
            </span>
          </p>
        </div>

        <ul className="self-start divide-y divide-line rounded-[var(--radius-lg)] border border-line md:mt-20">
          <ContactRow icon={<MailIcon width={18} height={18} />} label="Email">
            <ProtectedEmail reversed={reverseEmail(profile.email)} className={valueClass} showIcon={false} />
          </ContactRow>
          <ContactRow icon={<LinkedInIcon width={18} height={18} />} label="LinkedIn">
            <TrackedLink event="linkedin_click" href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={valueClass}>
              {profile.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
            </TrackedLink>
          </ContactRow>
          <ContactRow icon={<GitHubIcon width={18} height={18} />} label="GitHub">
            <TrackedLink event="github_click" href={profile.github} target="_blank" rel="noopener noreferrer" className={valueClass}>
              {profile.github.replace(/^https?:\/\/(www\.)?/, "")}
            </TrackedLink>
          </ContactRow>
          <ContactRow icon={<DownloadIcon width={18} height={18} />} label="CV">
            <TrackedLink event="cv_download" href={profile.cvUrl} download className={valueClass}>
              Download PDF
            </TrackedLink>
          </ContactRow>
        </ul>
      </div>
    </Section>
  );
}

function ContactRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-4 p-5 md:p-6">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-md)] border border-line text-muted" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="label-mono">{label}</p>
        <div className="mt-1">{children}</div>
      </div>
    </li>
  );
}
