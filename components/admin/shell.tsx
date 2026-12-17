"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cx } from "@/lib/ui";

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/profile", label: "Profile & site" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/experience", label: "Experience" },
  { href: "/admin/certifications", label: "Certifications" },
  { href: "/admin/media", label: "Media" },
] as const;

const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

/** Highlights the current section. Reads the URL, so it renders inside <Suspense>. */
export function AdminNav() {
  return <AdminNavList pathname={usePathname()} />;
}

/** The nav links; with pathname "" nothing is highlighted (Suspense fallback). */
export function AdminNavList({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Admin">
      <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {ADMIN_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-9 items-center rounded-[var(--radius-sm)] px-3 text-sm transition-colors",
                  active ? "bg-white/[0.06] font-medium text-fg" : "text-muted hover:bg-white/[0.03] hover:text-fg",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/session", { method: "DELETE" }).catch(() => {});
        router.replace("/admin/login");
        router.refresh();
      }}
      className="min-h-9 rounded-[var(--radius-sm)] px-3 text-left text-sm text-muted hover:bg-white/[0.03] hover:text-fg"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
