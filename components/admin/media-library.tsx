"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteMedia, updateMedia } from "@/lib/admin/actions";
import { formatBytes, isImageType } from "@/lib/admin/media";
import type { MediaItem } from "@/lib/types";
import { btn } from "@/lib/ui";
import { TextField } from "./fields";
import { Thumb, UploadButton } from "./media-fields";
import { ActionStatus, ConfirmButton, useAction, useEditor } from "./ui";

export type MediaRow = MediaItem & { usages: string[] };

export function MediaLibrary({ items, uploadsReady }: { items: MediaRow[]; uploadsReady: boolean }) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-line p-5">
        <div className="flex-1">
          <p className="text-sm font-medium">Upload a file</p>
          <p className="text-xs text-subtle">JPG, PNG, WebP, AVIF, GIF or PDF, up to 10 MB.</p>
        </div>
        {uploadsReady ? (
          <UploadButton
            accept="any"
            label="Choose file…"
            onUploaded={(f) => {
              setNotice(`Uploaded ${f.fileName}. Add alt text below so it's ready to use.`);
              router.refresh();
            }}
          />
        ) : (
          <p className="text-sm text-danger">Uploads aren&apos;t configured: add BLOB_READ_WRITE_TOKEN.</p>
        )}
        <p role="status" className="w-full text-sm text-accent empty:hidden">
          {notice}
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted">No files yet.</p>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <MediaCard item={item} onDeleted={() => router.refresh()} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MediaCard({ item, onDeleted }: { item: MediaRow; onDeleted: () => void }) {
  const editor = useEditor({ alt: item.alt, caption: item.caption ?? "", attribution: item.attribution ?? "" });
  const save = useAction();
  const remove = useAction();
  const [copied, setCopied] = useState(false);
  const isImage = isImageType(item.contentType);
  const inUse = item.usages.length > 0;

  return (
    <article className="space-y-4 rounded-[var(--radius-lg)] border border-line p-4" aria-label={item.fileName}>
      <div className="flex gap-4">
        {isImage ? (
          <Thumb url={item.url} alt={item.alt} className="h-24 w-32 shrink-0" />
        ) : (
          <div className="grid h-24 w-32 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-elevated font-mono text-xs text-muted">
            PDF
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-medium" title={item.fileName}>
            {item.fileName}
          </p>
          <p className="text-xs text-subtle">
            {formatBytes(item.size)} · {item.createdAt.slice(0, 10)}
          </p>
          <p className={`text-xs ${inUse ? "text-accent" : "text-subtle"}`}>
            {inUse ? `In use: ${item.usages.join(", ")}` : "Not used anywhere"}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              className={btn.small}
              onClick={async () => {
                await navigator.clipboard.writeText(item.url).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? "Copied" : "Copy URL"}
            </button>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className={btn.small}>
              Open ↗
            </a>
          </div>
        </div>
      </div>

      {isImage && (
        <div className="space-y-3">
          <TextField
            label="Default alt text"
            hint="Pre-filled when you choose this image for a page."
            value={editor.value.alt}
            onChange={(v) => editor.set("alt", v)}
          />
          <TextField label="Caption" value={editor.value.caption} onChange={(v) => editor.set("caption", v)} />
          <TextField label="Attribution" value={editor.value.attribution} onChange={(v) => editor.set("attribution", v)} />
        </div>
      )}

      <ActionStatus errors={[...save.errors, ...remove.errors]} message={save.message} />
      <div className="flex flex-wrap gap-2">
        {isImage && (
          <button
            type="button"
            className={btn.small}
            disabled={!editor.dirty || save.pending}
            onClick={() => save.run(() => updateMedia(item.id, editor.value), { success: "Saved.", onSuccess: () => editor.markSaved() })}
          >
            {save.pending ? "Saving…" : "Save details"}
          </button>
        )}
        <ConfirmButton
          label="Delete"
          title="Delete this file permanently?"
          confirmLabel="Delete permanently"
          disabled={inUse || remove.pending}
          onConfirm={() => remove.run(() => deleteMedia(item.id), { onSuccess: onDeleted })}
        >
          “{item.fileName}” will be deleted from storage. Any link to it will stop working. This can&apos;t be undone.
        </ConfirmButton>
        {inUse && <span className="self-center text-xs text-subtle">Replace it where it&apos;s used before deleting.</span>}
      </div>
    </article>
  );
}
