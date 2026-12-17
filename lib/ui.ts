/** Shared class strings for buttons and form controls. */

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold transition-[background-color,border-color,color,transform] duration-150 disabled:cursor-not-allowed disabled:opacity-50";

export const btn = {
  primary: `${btnBase} h-11 px-5 text-sm bg-accent text-accent-ink hover:bg-[#c4f04f] active:translate-y-px`,
  secondary: `${btnBase} h-11 px-5 text-sm border border-line text-fg hover:border-muted hover:bg-white/[0.03]`,
  ghost: `${btnBase} h-9 px-3 text-sm text-muted hover:text-fg hover:bg-white/[0.04]`,
  small: `${btnBase} h-8 px-3 text-xs border border-line text-fg hover:border-muted`,
  danger: `${btnBase} h-8 px-3 text-xs border border-danger/40 text-danger hover:bg-danger/10`,
};

export const input =
  "w-full rounded-[var(--radius-sm)] border border-line bg-bg px-3 py-2 text-sm text-fg placeholder:text-subtle focus:border-accent focus:outline-none";

export const textLink =
  "underline decoration-line underline-offset-4 transition-colors hover:decoration-accent hover:text-fg";

/** A standalone text link (e.g. "All QA projects →"): same look, 24px minimum tap height. */
export const actionLink = `${textLink} inline-flex min-h-6 items-center text-sm text-muted`;

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
