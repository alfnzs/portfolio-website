"use client";

import { upload } from "@vercel/blob/client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { registerMedia } from "@/lib/admin/actions";
import { formatBytes, isImageType, MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/admin/media";
import type { ImageRef, MediaItem } from "@/lib/types";
import { btn, cx, input } from "@/lib/ui";
import { Field, TextField } from "./fields";

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

export type Uploaded = { id: string; url: string; contentType: string; fileName: string };

const safeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-80) || "file";

/**
 * Browser → Vercel Blob upload (token from /api/media/upload), then the
 * registerMedia action records it in the media library.
 */
export function UploadButton({
  accept = "image",
  label = "Upload",
  onUploaded,
  disabled,
}: {
  accept?: "image" | "pdf" | "any";
  label?: string;
  onUploaded: (file: Uploaded) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const types = UPLOAD_TYPES.filter((t) =>
    accept === "any" ? true : accept === "pdf" ? t === "application/pdf" : isImageType(t),
  );

  async function onFile(file: File) {
    setError(null);
    if (!types.includes(file.type)) {
      setError(`That file type isn't allowed. Use ${accept === "pdf" ? "a PDF" : "JPG, PNG, WebP, AVIF or GIF"}.`);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_UPLOAD_BYTES)}.`);
      return;
    }
    setProgress(0);
    try {
      const blob = await upload(`uploads/${safeName(file.name)}`, file, {
        access: "public",
        handleUploadUrl: "/api/media/upload",
        contentType: file.type,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });
      const result = await registerMedia({ url: blob.url, alt: "" });
      if (!result.ok) throw new Error(result.errors.join(" "));
      onUploaded({ id: result.data, url: blob.url, contentType: file.type, fileName: file.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={inputRef}
        type="file"
        accept={types.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <button
        type="button"
        className={btn.small}
        disabled={disabled || progress !== null}
        onClick={() => inputRef.current?.click()}
      >
        {progress !== null ? `Uploading… ${progress}%` : label}
      </button>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image picker                                                        */
/* ------------------------------------------------------------------ */

export function Thumb({ url, alt, className }: { url: string; alt: string; className?: string }) {
  if (!url) return <div className={cx("rounded-[var(--radius-sm)] bg-elevated", className)} aria-hidden />;
  // Admin preview of any URL (pasted links too): unoptimized skips the image-host allowlist.
  return (
    <Image
      src={url}
      alt={alt}
      width={224}
      height={160}
      unoptimized
      className={cx("rounded-[var(--radius-sm)] bg-elevated object-cover", className)}
    />
  );
}

/**
 * Edit an ImageRef: pick from the media library, upload a new file, or
 * paste a URL — plus alt text (required for any image) and caption.
 */
export function ImageField({
  label,
  value,
  onChange,
  media,
  caption = false,
  hint,
}: {
  label: string;
  value: ImageRef;
  onChange: (v: ImageRef) => void;
  media: MediaItem[];
  caption?: boolean;
  hint?: string;
}) {
  const images = media.filter((m) => isImageType(m.contentType) || /\.(svg|png|jpe?g|webp|avif|gif)$/i.test(m.url));
  const pickerId = useId();
  const choose = (url: string) => {
    const item = images.find((m) => m.url === url);
    onChange({ ...value, url, alt: value.alt || item?.alt || "" });
  };

  return (
    <div className="space-y-4 rounded-[var(--radius-md)] border border-line p-4">
      <div className="flex items-start gap-4">
        <Thumb url={value.url} alt="" className="h-20 w-28 shrink-0" />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-medium">{label}</p>
          {hint && <p className="text-xs text-subtle">{hint}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={pickerId} className="sr-only">
              Choose from media library
            </label>
            <select
              id={pickerId}
              value={images.some((m) => m.url === value.url) ? value.url : ""}
              onChange={(e) => e.target.value && choose(e.target.value)}
              className={cx(input, "w-auto max-w-full py-1.5 text-xs")}
            >
              <option value="">Choose from library…</option>
              {images.map((m) => (
                <option key={m.id} value={m.url}>
                  {m.fileName}
                </option>
              ))}
            </select>
            <UploadButton onUploaded={(f) => choose(f.url)} />
            {value.url && (
              <button type="button" className={btn.small} onClick={() => onChange({ url: "", alt: "" })}>
                Remove image
              </button>
            )}
          </div>
        </div>
      </div>
      <Field label="Image URL" hint="Filled in automatically when you choose or upload. You can also paste a link.">
        {(id, d) => (
          <input
            id={id}
            type="url"
            aria-describedby={d}
            value={value.url}
            onChange={(e) => onChange({ ...value, url: e.target.value })}
            className={input}
          />
        )}
      </Field>
      <TextField
        label="Alt text"
        required={Boolean(value.url)}
        hint="Describe what the image shows for people who can't see it."
        value={value.alt}
        onChange={(alt) => onChange({ ...value, alt })}
      />
      {caption && (
        <TextField label="Caption" value={value.caption} onChange={(c) => onChange({ ...value, caption: c || undefined })} />
      )}
    </div>
  );
}
