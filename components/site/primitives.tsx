import Image from "next/image";
import type { ReactNode } from "react";
import { CATEGORY_LABEL, type ImageRef, type ProjectCategory } from "@/lib/types";
import { cx } from "@/lib/ui";
import { isBlobUrl } from "@/lib/admin/media";

/** Category tag — lime dot for QA, violet dot for Web (text carries meaning too). */
export function CategoryTag({ category, className }: { category: ProjectCategory; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-muted",
        className,
      )}
    >
      <span
        aria-hidden
        className={cx("h-1.5 w-1.5 rounded-full", category === "qa" ? "bg-accent" : "bg-violet")}
      />
      {CATEGORY_LABEL[category]}
    </span>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-white/[0.04] px-2 py-0.5 text-xs text-muted">
      {children}
    </span>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  as: Tag = "h2",
}: {
  /** Put on the heading so a parent <Section labelledBy> can reference it. */
  id?: string;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-3">
        {eyebrow && <p className="label-mono">{eyebrow}</p>}
        <Tag
          id={id}
          className={cx(
            "font-semibold tracking-tight text-balance",
            Tag === "h1" ? "text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08]" : "text-2xl md:text-[2rem] leading-tight",
          )}
        >
          {title}
        </Tag>
        {description && <div className="text-base leading-relaxed text-muted">{description}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** next/image wrapper: SVG and unknown remote files are served unoptimized. */
export function Picture({
  image,
  sizes,
  priority,
  className,
}: {
  image: ImageRef;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!image?.url) {
    return <div className={cx("h-full w-full bg-elevated", className)} role="img" aria-label={image?.alt ?? ""} />;
  }
  // Optimize local files and Vercel Blob uploads (allowlisted in next.config.ts).
  // Any other pasted URL is served as-is, so an unknown host can't break the page.
  const optimizable = (image.url.startsWith("/") || isBlobUrl(image.url)) && !/\.svg($|\?)/i.test(image.url);
  return (
    <Image
      src={image.url}
      alt={image.alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!optimizable}
      className={cx("object-cover", className)}
    />
  );
}

export function Section({
  children,
  className,
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  labelledBy?: string;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx("container-page scroll-mt-20 py-16 md:py-24", className)}>
      {children}
    </section>
  );
}
