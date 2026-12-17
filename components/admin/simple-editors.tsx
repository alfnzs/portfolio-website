"use client";

import { useRouter } from "next/navigation";
import { deleteItem, saveCertification, saveExperience, type ActionResult } from "@/lib/admin/actions";
import type { Certification, Experience } from "@/lib/types";
import { ListField, MonthField, SelectField, TextArea, TextField } from "./fields";
import { ActionStatus, ConfirmButton, Fieldset, SaveBar, useAction, useEditor } from "./ui";

/** Save/delete wiring shared by the single-document editors below. */
function useDocEditor<T extends { id: string }>(
  doc: T,
  opts: {
    list: string;
    collection: "experience" | "certifications";
    save: (id: string | null, value: T) => Promise<ActionResult<string>>;
  },
) {
  const router = useRouter();
  const isNew = !doc.id;
  const editor = useEditor(doc);
  const save = useAction();
  const remove = useAction();

  const onSave = () =>
    save.run(() => opts.save(isNew ? null : doc.id, editor.value), {
      success: isNew ? "Created." : "Saved. The public site is updated.",
      onSuccess: (id) => {
        editor.markSaved();
        if (isNew) router.replace(`${opts.list}/${id}`);
      },
    });

  const onDelete = () =>
    remove.run(() => deleteItem(opts.collection, doc.id), {
      onSuccess: () => {
        editor.markSaved();
        router.replace(opts.list);
      },
    });

  return { editor, save, remove, isNew, onSave, onDelete };
}

const EXPERIENCE_TYPES = [
  { value: "work", label: "Work" },
  { value: "organization", label: "Organization" },
  { value: "teaching", label: "Teaching" },
  { value: "education", label: "Education" },
] as const;

export function ExperienceEditor({ item }: { item: Experience }) {
  const { editor, save, remove, isNew, onSave, onDelete } = useDocEditor(item, {
    list: "/admin/experience",
    collection: "experience",
    save: saveExperience,
  });
  const e = editor.value;
  const set = editor.set;

  return (
    <div className="space-y-10">
      <Fieldset legend="Entry" description="Education entries appear in the Education section; everything else in the timeline.">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField label="Role or degree" required value={e.role} onChange={(v) => set("role", v)} />
          <TextField label="Organization or school" value={e.organization} onChange={(v) => set("organization", v)} />
          <SelectField label="Type" value={e.type} options={EXPERIENCE_TYPES} onChange={(v) => set("type", v)} />
          <TextField label="Location" value={e.location} onChange={(v) => set("location", v || undefined)} />
          <MonthField label="Start" value={e.startDate} onChange={(v) => set("startDate", v)} />
          <MonthField label="End" hint="Leave empty for “Present”." value={e.endDate} onChange={(v) => set("endDate", v || undefined)} />
        </div>
        <TextField
          label="Date label (optional)"
          hint="Replaces the dates, e.g. “2026 – 9 Feb 2027”."
          value={e.dateLabel}
          onChange={(v) => set("dateLabel", v || undefined)}
        />
        <TextArea label="Description" rows={3} value={e.description} onChange={(v) => set("description", v)} />
        <ListField label="Highlights" value={e.highlights} onChange={(v) => set("highlights", v)} />
      </Fieldset>

      <SaveBar dirty={editor.dirty} pending={save.pending} onSave={onSave} state={save}>
        {!isNew && (
          <ConfirmButton
            label="Delete"
            title="Delete this entry?"
            confirmLabel="Delete permanently"
            disabled={save.pending || remove.pending}
            onConfirm={onDelete}
          >
            “{item.role || item.organization}” will be removed from the site. This can&apos;t be undone.
          </ConfirmButton>
        )}
      </SaveBar>
      <ActionStatus errors={remove.errors} message={null} />
    </div>
  );
}

export function CertificationEditor({ item }: { item: Certification }) {
  const { editor, save, remove, isNew, onSave, onDelete } = useDocEditor(item, {
    list: "/admin/certifications",
    collection: "certifications",
    save: saveCertification,
  });
  const c = editor.value;
  const set = editor.set;

  return (
    <div className="space-y-10">
      <Fieldset legend="Certification">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField label="Title" required value={c.title} onChange={(v) => set("title", v)} />
          <TextField label="Issuer" value={c.issuer} onChange={(v) => set("issuer", v)} />
          <MonthField label="Issued" value={c.issuedDate} onChange={(v) => set("issuedDate", v)} />
          <MonthField label="Expires" hint="Leave empty if it doesn't expire." value={c.expiryDate} onChange={(v) => set("expiryDate", v || undefined)} />
        </div>
        <TextField
          label="Credential link"
          type="url"
          hint="Verification page, or a PDF uploaded under Media."
          value={c.credentialUrl}
          onChange={(v) => set("credentialUrl", v || undefined)}
        />
      </Fieldset>

      <SaveBar dirty={editor.dirty} pending={save.pending} onSave={onSave} state={save}>
        {!isNew && (
          <ConfirmButton
            label="Delete"
            title="Delete this certification?"
            confirmLabel="Delete permanently"
            disabled={save.pending || remove.pending}
            onConfirm={onDelete}
          >
            “{item.title}” will be removed from the site. This can&apos;t be undone.
          </ConfirmButton>
        )}
      </SaveBar>
      <ActionStatus errors={remove.errors} message={null} />
    </div>
  );
}
