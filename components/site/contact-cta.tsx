import { getProfile } from "@/lib/content";
import { reverseEmail } from "@/lib/format";
import { btn } from "@/lib/ui";
import { DownloadIcon, GitHubIcon, LinkedInIcon } from "@/components/icons";
import { ProtectedEmail } from "./protected-email";
import { TrackedLink } from "./tracked";

export async function ContactCta() {
  const profile = await getProfile();
  return (
    <section aria-labelledby="contact-cta" className="container-page pb-24">
      <div className="rounded-[var(--radius-lg)] border border-line bg-panel px-6 py-12 md:px-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-end">
          <div className="space-y-4">
            <p className="label-mono">
              <span className="mr-2 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-accent" aria-hidden />
              {profile.availability}
            </p>
            <h2 id="contact-cta" className="text-2xl font-semibold tracking-tight text-balance md:text-[2rem] md:leading-tight">
              Looking for a tester who can talk to developers in their own language?
            </h2>
            <p className="max-w-xl text-muted">
              I&apos;d be glad to walk you through how I test, what I&apos;ve found, and how I report it.
            </p>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <ProtectedEmail reversed={reverseEmail(profile.email)} className={btn.primary} />
            <div className="flex flex-wrap gap-3">
              <TrackedLink event="linkedin_click" href={profile.linkedin} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
                <LinkedInIcon /> LinkedIn
              </TrackedLink>
              <TrackedLink event="github_click" href={profile.github} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
                <GitHubIcon /> GitHub
              </TrackedLink>
              <TrackedLink event="cv_download" href={profile.cvUrl} download className={btn.secondary}>
                <DownloadIcon /> CV
              </TrackedLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
