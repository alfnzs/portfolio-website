"use client";

import { useEffect, type AnchorHTMLAttributes, type ReactNode } from "react";
import { track, type AnalyticsEvent } from "@/lib/analytics";

/** An <a> that records an analytics event on click. */
export function TrackedLink({
  event,
  params,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  event: AnalyticsEvent;
  params?: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <a
      {...props}
      onClick={(e) => {
        track(event, params);
        props.onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}

/** Records a project view once per mount. */
export function TrackProjectView({ slug }: { slug: string }) {
  useEffect(() => {
    track("project_view", { slug });
  }, [slug]);
  return null;
}
