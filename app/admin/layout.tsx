import type { Metadata } from "next";

/** The admin area is never indexed or linked from public pages (PRD §10). */
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-dvh flex-col bg-bg">{children}</div>;
}
