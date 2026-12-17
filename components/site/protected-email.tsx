"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";
import { MailIcon } from "@/components/icons";

/**
 * Email link that isn't present in the server HTML (PUB-10). The address is
 * passed reversed and only assembled in the browser, which stops most
 * scrapers. Before hydration a neutral "Show email" placeholder renders.
 */
const subscribe = () => () => {};

export function ProtectedEmail({
  reversed,
  className,
  showIcon = true,
}: {
  reversed: string;
  className?: string;
  showIcon?: boolean;
}) {
  const email = useSyncExternalStore(
    subscribe,
    () => reversed.split("").reverse().join(""),
    () => null,
  );

  if (!email) {
    return (
      <span className={className} aria-live="polite">
        {showIcon && <MailIcon />}
        <span>Email</span>
      </span>
    );
  }

  return (
    <a href={`mailto:${email}`} className={className} onClick={() => track("contact_click")}>
      {showIcon && <MailIcon />}
      <span>{email}</span>
    </a>
  );
}
