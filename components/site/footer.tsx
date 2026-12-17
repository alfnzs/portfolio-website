import Link from "next/link";
import { getProfile } from "@/lib/content";
import { reverseEmail } from "@/lib/format";
import { GitHubIcon, LinkedInIcon } from "@/components/icons";
import { NAV_ITEMS } from "@/lib/nav";
import { ProtectedEmail } from "./protected-email";
import { TrackedLink } from "./tracked";

export async function SiteFooter() {
  const profile = await getProfile();
  const linkClass =
    "inline-flex min-h-6 items-center gap-2 text-sm text-muted transition-colors hover:text-fg";

  return (
    <footer className="mt-auto border-t border-line">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="font-semibold">{profile.name}</p>
          <p className="max-w-sm text-sm text-muted">{profile.headline}</p>
          <p className="label-mono">{profile.footerText}</p>
        </div>
        <div>
          <p className="label-mono mb-4">Pages</p>
          <ul className="grid grid-cols-2 gap-y-1 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-6 items-center text-muted transition-colors hover:text-fg">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-mono mb-4">Elsewhere</p>
          <ul className="space-y-1">
            <li>
              <ProtectedEmail reversed={reverseEmail(profile.email)} className={linkClass} />
            </li>
            <li>
              <TrackedLink event="linkedin_click" href={profile.linkedin} className={linkClass} target="_blank" rel="noopener noreferrer">
                <LinkedInIcon /> LinkedIn
              </TrackedLink>
            </li>
            <li>
              <TrackedLink event="github_click" href={profile.github} className={linkClass} target="_blank" rel="noopener noreferrer">
                <GitHubIcon /> GitHub
              </TrackedLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
