"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { NAV_ITEMS } from "@/lib/nav";
import { cx } from "@/lib/ui";

function isActive(pathname: string | null, href: string) {
  return !!pathname && (pathname === href || pathname.startsWith(`${href}/`));
}

/** Desktop links with an accent underline on the active item. */
export function NavLinks() {
  const pathname = usePathname();
  return <NavList pathname={pathname} />;
}

/** Static version (no active state) used as the Suspense fallback. */
export function NavList({ pathname = null }: { pathname?: string | null }) {
  return (
    <ul className="hidden items-center gap-1 md:flex">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-colors duration-150",
                active ? "text-fg" : "text-muted hover:text-fg",
              )}
            >
              {item.label}
              {active && (
                <span className="absolute inset-x-3 -bottom-[13px] h-px bg-accent" aria-hidden />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileNav({ cvUrl }: { cvUrl: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the menu when the route changes.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-fg hover:bg-white/5"
      >
        {open ? <CloseIcon width={20} height={20} /> : <MenuIcon width={20} height={20} />}
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)]"
      >
        <ul className="container-page flex flex-col py-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex items-center justify-between border-b border-line/60 py-3.5 text-base",
                    active ? "text-fg" : "text-muted",
                  )}
                >
                  {item.label}
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />}
                </Link>
              </li>
            );
          })}
          <li className="pt-2">
            <a href={cvUrl} className="inline-flex min-h-10 items-center text-sm font-semibold text-accent" download>
              Download CV
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}
