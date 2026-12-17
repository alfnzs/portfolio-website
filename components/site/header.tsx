import Link from "next/link";
import { Suspense } from "react";
import { getProfile } from "@/lib/content";
import { DownloadIcon } from "@/components/icons";
import { btn } from "@/lib/ui";
import { MobileNav, NavLinks, NavList } from "./nav";
import { TrackedLink } from "./tracked";

export async function SiteHeader() {
  const profile = await getProfile();

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-md">
      <nav aria-label="Main" className="container-page relative flex h-16 items-center justify-between gap-6">
        <Link href="/" className="group flex items-center gap-3">
          <span
            aria-hidden
            className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] border border-line font-mono text-[11px] font-medium text-fg transition-colors group-hover:border-accent"
          >
            AZ
          </span>
          <span className="text-sm font-semibold tracking-tight">
            {profile.name}
            <span className="hidden font-normal text-subtle lg:inline"> · QA Engineer</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <Suspense fallback={<NavList />}>
            <NavLinks />
          </Suspense>
          <TrackedLink
            event="cv_download"
            href={profile.cvUrl}
            download
            className={`${btn.small} hidden h-9 md:inline-flex`}
          >
            <DownloadIcon /> CV
          </TrackedLink>
          <Suspense fallback={<div className="h-10 w-10 md:hidden" />}>
            <MobileNav cvUrl={profile.cvUrl} />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
