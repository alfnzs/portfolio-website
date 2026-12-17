import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, AdminNavList, SignOutButton } from "@/components/admin/shell";

/**
 * Signed-in admin shell. The frame is static; each page verifies the
 * session itself (requireAdmin) inside the Suspense boundary, because a
 * request-time cookie read can't be part of the prerendered shell.
 */
export default function CmsLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-line md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex flex-col gap-4 p-4 md:sticky md:top-0 md:h-dvh md:p-5">
          <div className="flex items-center justify-between md:block">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] border border-line font-mono text-xs">
                AZ
              </span>
              <span className="text-sm font-semibold">Admin</span>
            </Link>
          </div>
          <Suspense fallback={<AdminNavList pathname="" />}>
            <AdminNav />
          </Suspense>
          <div className="mt-auto hidden flex-col gap-1 border-t border-line pt-4 md:flex">
            <Link href="/" target="_blank" className="flex min-h-9 items-center px-3 text-sm text-muted hover:text-fg">
              View site ↗
            </Link>
            <SignOutButton />
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
        <div className="mt-16 flex gap-2 border-t border-line pt-4 md:hidden">
          <Link href="/" target="_blank" className="flex min-h-9 items-center px-3 text-sm text-muted">
            View site ↗
          </Link>
          <SignOutButton />
        </div>
      </main>
    </div>
  );
}
