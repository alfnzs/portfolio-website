"use client";

import { useId, useState, type ReactNode } from "react";
import { cx, input } from "@/lib/ui";

/**
 * Form fields for the CMS. Each is a labelled control bound to one value;
 * validation happens on the server when saving (lib/validate.ts, strict).
 */

type FieldProps = { label: string; hint?: ReactNode; required?: boolean; className?: string };

export function Field({
  label,
  hint,
  required,
  className,
  children,
}: FieldProps & { children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="text-subtle"> (required)</span>}
      </label>
      {children(id, hintId)}
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-subtle">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextField({
  value,
  onChange,
  type = "text",
  placeholder,
  ...field
}: FieldProps & {
  value: string | undefined;
  onChange: (v: string) => void;
  type?: "text" | "url" | "email";
  placeholder?: string;
}) {
  return (
    <Field {...field}>
      {(id, describedBy) => (
        <input
          id={id}
          type={type}
          value={value ?? ""}
          placeholder={placeholder}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        />
      )}
    </Field>
  );
}

export function TextArea({
  value,
  onChange,
  rows = 4,
  ...field
}: FieldProps & { value: string | undefined; onChange: (v: string) => void; rows?: number }) {
  return (
    <Field {...field}>
      {(id, describedBy) => (
        <textarea
          id={id}
          rows={rows}
          value={value ?? ""}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={cx(input, "leading-relaxed")}
        />
      )}
    </Field>
  );
}

/**
 * A list of strings edited as text: one item per line, or — with
 * `paragraphs` — one item per blank-line-separated block. Keeps its own
 * text so typing a new line isn't swallowed by the conversion.
 */
export function ListField({
  value,
  onChange,
  rows = 4,
  paragraphs = false,
  ...field
}: FieldProps & { value: string[]; onChange: (v: string[]) => void; rows?: number; paragraphs?: boolean }) {
  const sep = paragraphs ? "\n\n" : "\n";
  const [text, setText] = useState(() => value.join(sep));
  const hint = field.hint ?? (paragraphs ? "Separate paragraphs with an empty line." : "One item per line.");
  return (
    <Field {...field} hint={hint}>
      {(id, describedBy) => (
        <textarea
          id={id}
          rows={rows}
          value={text}
          aria-describedby={describedBy}
          onChange={(e) => {
            setText(e.target.value);
            onChange(
              e.target.value
                .split(paragraphs ? /\n\s*\n/ : /\n/)
                .map((s) => s.trim())
                .filter(Boolean),
            );
          }}
          className={cx(input, "leading-relaxed")}
        />
      )}
    </Field>
  );
}

export function SelectField<T extends string>({
  value,
  onChange,
  options,
  ...field
}: FieldProps & { value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[] }) {
  return (
    <Field {...field}>
      {(id, describedBy) => (
        <select
          id={id}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value as T)}
          className={input}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function NumberField({
  value,
  onChange,
  min,
  ...field
}: FieldProps & { value: number | undefined; onChange: (v: number | undefined) => void; min?: number }) {
  return (
    <Field {...field}>
      {(id, describedBy) => (
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          value={value ?? ""}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          className={input}
        />
      )}
    </Field>
  );
}

/** Month picker storing "YYYY-MM" ("" = not set). */
export function MonthField({
  value,
  onChange,
  ...field
}: FieldProps & { value: string | undefined; onChange: (v: string) => void }) {
  // <input type="month"> needs YYYY-MM; a year-only value shows as January.
  const shown = value && /^\d{4}$/.test(value) ? `${value}-01` : (value ?? "");
  return (
    <Field {...field}>
      {(id, describedBy) => (
        <input
          id={id}
          type="month"
          value={shown}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        />
      )}
    </Field>
  );
}

export function CheckboxField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="mt-0.5 text-xs leading-relaxed text-subtle">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Repeating items                                                     */
/* ------------------------------------------------------------------ */

/**
 * An ordered list of sub-items (skills, QA artifacts, links, gallery
 * images) with add, remove and move up/down. `render` edits one item.
 */
export function Repeater<T>({
  label,
  items,
  onChange,
  newItem,
  itemTitle,
  render,
  addLabel = "Add",
  empty = "Nothing here yet.",
}: {
  label: string;
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  itemTitle: (item: T, index: number) => string;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  addLabel?: string;
  empty?: string;
}) {
  // Stable React keys that travel with each item, so fields that keep their
  // own state (ListField) stay attached to the right item on move/remove.
  const [keys, setKeys] = useState<number[]>(() => items.map((_, i) => i));
  const [nextKey, setNextKey] = useState(items.length);
  const rowKeys = keys.length === items.length ? keys : items.map((_, i) => nextKey + i);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const reorder = <X,>(list: X[]) => {
      const next = [...list];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x as X);
      return next;
    };
    setKeys(reorder(rowKeys));
    onChange(reorder(items));
  };
  const remove = (index: number) => {
    setKeys(rowKeys.filter((_, j) => j !== index));
    onChange(items.filter((_, j) => j !== index));
  };
  const add = () => {
    setKeys([...rowKeys, nextKey + items.length]);
    setNextKey(nextKey + items.length + 1);
    onChange([...items, newItem()]);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{label}</p>
      {items.length === 0 && <p className="text-sm text-subtle">{empty}</p>}
      <ol className="space-y-3">
        {items.map((item, i) => (
          <li key={rowKeys[i]} className="rounded-[var(--radius-md)] border border-line bg-elevated/40">
            <div className="flex items-center gap-2 border-b border-line px-4 py-2">
              <span className="label-mono w-6">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{itemTitle(item, i) || "Untitled"}</span>
              <IconButton label={`Move “${itemTitle(item, i)}” up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                ↑
              </IconButton>
              <IconButton
                label={`Move “${itemTitle(item, i)}” down`}
                disabled={i === items.length - 1}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </IconButton>
              <IconButton label={`Remove “${itemTitle(item, i)}”`} onClick={() => remove(i)}>
                ✕
              </IconButton>
            </div>
            <div className="space-y-4 p-4">
              {render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={add}
        className="min-h-9 rounded-[var(--radius-sm)] border border-dashed border-line px-3 text-sm text-muted hover:border-muted hover:text-fg"
      >
        + {addLabel}
      </button>
    </div>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-[var(--radius-sm)] text-sm text-muted hover:bg-white/[0.05] hover:text-fg disabled:opacity-30"
    >
      {children}
    </button>
  );
}
