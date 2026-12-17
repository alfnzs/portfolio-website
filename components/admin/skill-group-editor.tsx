"use client";

import { useRouter } from "next/navigation";
import { deleteItem, saveSkillGroup } from "@/lib/admin/actions";
import { emptySkill } from "@/lib/admin/templates";
import type { Skill, SkillGroup } from "@/lib/types";
import { CheckboxField, Repeater, SelectField, TextArea, TextField } from "./fields";
import { ActionStatus, ConfirmButton, Fieldset, SaveBar, useAction, useEditor } from "./ui";

export function SkillGroupEditor({
  group,
  projects,
}: {
  group: SkillGroup;
  projects: { slug: string; title: string }[];
}) {
  const router = useRouter();
  const isNew = !group.id;
  const editor = useEditor(group);
  const save = useAction();
  const remove = useAction();
  const g = editor.value;
  const projectOptions = [{ value: "", label: "— None —" }, ...projects.map((p) => ({ value: p.slug, label: p.title }))];

  return (
    <div className="space-y-10">
      <Fieldset legend="Group">
        <TextField label="Title" required value={g.title} onChange={(v) => editor.set("title", v)} />
        <TextArea
          label="Why this group matters for QA"
          rows={3}
          hint="Shown under the group title on the Skills page and on the home page."
          value={g.description}
          onChange={(v) => editor.set("description", v)}
        />
      </Fieldset>

      <Fieldset
        legend="Skills"
        description="Hidden skills stay in the CMS but don't appear on the site — use that until you can explain a real example."
      >
        <Repeater<Skill>
          label="Skills in this group"
          items={g.skills}
          onChange={(v) => editor.set("skills", v)}
          newItem={emptySkill}
          itemTitle={(s) => `${s.name}${s.visible ? "" : " (hidden)"}`}
          addLabel="Add skill"
          empty="No skills yet."
          render={(s, update) => (
            <>
              <div className="grid gap-5 md:grid-cols-2">
                <TextField label="Name" required value={s.name} onChange={(name) => update({ name })} />
                <TextField
                  label="Experience label"
                  hint="Honest and specific, e.g. “Used daily at internship”. Never a percentage."
                  value={s.experienceLabel}
                  onChange={(experienceLabel) => update({ experienceLabel })}
                />
              </div>
              <TextArea label="How I use it" rows={2} value={s.usage} onChange={(usage) => update({ usage })} />
              <div className="grid gap-5 md:grid-cols-2">
                <SelectField
                  label="Applied in project"
                  value={s.appliedProjectSlug ?? ""}
                  options={projectOptions}
                  onChange={(v) => update({ appliedProjectSlug: v || undefined })}
                />
                <TextField
                  label="Applied context"
                  hint="Role or situation, e.g. “Vidio — Android TV internship”."
                  value={s.appliedContext}
                  onChange={(appliedContext) => update({ appliedContext })}
                />
              </div>
              <TextArea
                label="Value / what it showed"
                rows={2}
                value={s.value}
                onChange={(value) => update({ value })}
              />
              <CheckboxField label="Show on the site" checked={s.visible} onChange={(visible) => update({ visible })} />
            </>
          )}
        />
      </Fieldset>

      <SaveBar
        dirty={editor.dirty}
        pending={save.pending}
        state={save}
        onSave={() =>
          save.run(() => saveSkillGroup(isNew ? null : group.id, g), {
            success: isNew ? "Skill group created." : "Saved. The public site is updated.",
            onSuccess: (id) => {
              editor.markSaved();
              if (isNew) router.replace(`/admin/skills/${id}`);
            },
          })
        }
      >
        {!isNew && (
          <ConfirmButton
            label="Delete group"
            title="Delete this skill group?"
            confirmLabel="Delete permanently"
            disabled={save.pending || remove.pending}
            onConfirm={() =>
              remove.run(() => deleteItem("skillGroups", group.id), {
                onSuccess: () => {
                  editor.markSaved();
                  router.replace("/admin/skills");
                },
              })
            }
          >
            “{group.title}” and its {group.skills.length} skills will be removed from the CMS and the site. This
            can&apos;t be undone.
          </ConfirmButton>
        )}
      </SaveBar>
      <ActionStatus errors={remove.errors} message={null} />
    </div>
  );
}
