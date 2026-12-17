"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Next.js keeps recently visited pages mounted (hidden) and restores their
 * state. For editors that's wrong on a fresh visit: reopening "New project"
 * would show the last, already-saved form. Reset on link/redirect
 * navigations; keep drafts on browser back/forward.
 */
export function FreshOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
