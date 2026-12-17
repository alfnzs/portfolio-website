"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin/actions";
import { btn, cx } from "@/lib/ui";

/* ------------------------------------------------------------------ */
/* Running Server Actions                                              */
/* ------------------------------------------------------------------ */

export type ActionState = { errors: string[]; message: string | null };

/**
 * Run a Server Action and keep its outcome for display. A thrown error
 * (network, expired deploy) is shown as a message instead of crashing.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ActionState>({ errors: [], message: null });

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    opts: { success?: string; onSuccess?: (data: T) => void; onError?: () => void } = {},
  ) {
    setState({ errors: [], message: null });
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          setState({ errors: [], message: opts.success ?? null });
          opts.onSuccess?.(result.data);
        } else {
          setState({ errors: result.errors, message: null });
          opts.onError?.();
        }
      } catch {
        opts.onError?.();
        setState({
          errors: ["Couldn't reach the server. Check your connection, then reload the page and try again."],
          message: null,
        });
      }
    });
  }

  return { pending, ...state, run, clear: () => setState({ errors: [], message: null }) };
}

/** Errors (assertive) and success messages (polite) for screen readers too. */
export function ActionStatus({ errors, message, title = "Not saved" }: ActionState & { title?: string }) {
  return (
    <>
      <div role="alert" className="empty:hidden">
        {errors.length > 0 && (
          <div className="rounded-[var(--radius-md)] border border-danger/40 bg-danger/5 p-3 text-sm text-danger">
            <p className="font-medium">{errors.length === 1 ? `${title}:` : `${title} — ${errors.length} problems:`}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p role="status" className="text-sm text-accent empty:hidden">
        {message}
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Editing state                                                       */
/* ------------------------------------------------------------------ */

/**
 * Local form state for one document, with a dirty flag and a browser
 * warning before leaving the page with unsaved changes.
 */
export function useEditor<T extends object>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [saved, setSaved] = useState<string>(() => JSON.stringify(initial));
  const dirty = JSON.stringify(value) !== saved;

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return {
    value,
    dirty,
    set: <K extends keyof T>(key: K, v: T[K]) => setValue((prev) => ({ ...prev, [key]: v })),
    replace: setValue,
    /** Record `v` (default: the current value) as the saved state. */
    markSaved: (v: T = value) => setSaved(JSON.stringify(v)),
  };
}

/* ------------------------------------------------------------------ */
/* Confirmation                                                        */
/* ------------------------------------------------------------------ */

/** A button that opens a native modal dialog before doing something permanent. */
export function ConfirmButton({
  label,
  title,
  children,
  confirmLabel,
  onConfirm,
  disabled,
  className = btn.danger,
}: {
  label: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" disabled={disabled} className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-[var(--radius-lg)] border border-line bg-elevated p-6 text-fg backdrop:bg-black/60"
      >
        <h2 id={titleId} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <form method="dialog" className="mt-6 flex justify-end gap-2">
          <button type="submit" className={btn.secondary} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            className={cx(btn.primary, "bg-danger text-white hover:bg-danger/90")}
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </form>
      </dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Layout bits                                                         */
/* ------------------------------------------------------------------ */

export function SaveBar({
  dirty,
  pending,
  onSave,
  state,
  children,
}: {
  dirty: boolean;
  pending: boolean;
  onSave: () => void;
  state: ActionState;
  children?: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-10 space-y-3 border-t border-line bg-bg/95 px-5 py-4 backdrop-blur md:-mx-10 md:px-10">
      <ActionStatus {...state} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={onSave} disabled={pending} className={btn.primary}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <span className="text-sm text-subtle">{dirty ? "Unsaved changes" : "All changes saved"}</span>
        <div className="ml-auto flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

export function Fieldset({ legend, description, children }: { legend: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-5 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <div>
        <legend className="text-base font-semibold tracking-tight">{legend}</legend>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {children}
    </fieldset>
  );
}
