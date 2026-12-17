"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteProject, saveProject, setProjectStatus } from "@/lib/admin/actions";
import { emptyArtifact } from "@/lib/admin/templates";
import { slugify } from "@/lib/format";
import type { LinkRef, MediaItem, Project, ProjectStatus, QAArtifact } from "@/lib/types";
import { btn } from "@/lib/ui";
import {
  CheckboxField,
  ListField,
  MonthField,
  NumberField,
  Repeater,
  SelectField,
  TextArea,
  TextField,
} from "./fields";
import { ImageField } from "./media-fields";
import { StatusBadge } from "./page-header";
import { ActionStatus, ConfirmButton, Fieldset, SaveBar, useAction, useEditor } from "./ui";

const CATEGORY_OPTIONS = [
  { value: "qa", label: "QA / Testing" },
  { value: "web", label: "Web Development" },
] as const;

const ARTIFACT_TYPES = [
  { value: "scenario", label: "Test scenario" },
  { value: "test-case", label: "Test case" },
  { value: "defect", label: "Defect report" },
  { value: "checklist", label: "Checklist" },
  { value: "link", label: "External link" },
] as const;

const SEVERITIES = [
  { value: "", label: "—" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
] as const;

export function ProjectEditor({ project, media }: { project: Project; media: MediaItem[] }) {
  const router = useRouter();
  const isNew = !project.id;
  const editor = useEditor(project);
  const save = useAction();
  const status = useAction();
  const remove = useAction();
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const p = editor.value;
  const { set } = editor;

  function onSave() {
    status.clear();
    save.run(() => saveProject(isNew ? null : project.id, p), {
      success: isNew ? "Project created." : "Saved. The public site is updated.",
      onSuccess: (id) => {
        editor.markSaved();
        if (isNew) router.replace(`/admin/projects/${id}`);
      },
    });
  }

  function changeStatus(next: ProjectStatus, message: string) {
    save.clear();
    status.run(() => setProjectStatus(project.id, next), {
      success: message,
      onSuccess: () => {
        const updated = { ...p, status: next };
        editor.replace(updated);
        editor.markSaved(updated);
      },
    });
  }

  const busy = save.pending || status.pending || remove.pending;

  return (
    <div className="space-y-10">
      {!isNew && (
        <section aria-label="Publishing" className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-line p-4">
          <StatusBadge status={p.status} />
          <span className="text-sm text-muted">
            {p.status === "published" && "Visible on the public site."}
            {p.status === "draft" && "Not public. Preview it, then publish."}
            {p.status === "archived" && "Hidden from the public site; kept for later."}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Link href={`/admin/projects/${project.id}/preview`} target="_blank" className={btn.small}>
              Preview ↗
            </Link>
            {p.status !== "published" && (
              <button
                type="button"
                className={btn.small}
                disabled={busy || editor.dirty}
                onClick={() => changeStatus("published", "Published. It's now on the public site.")}
              >
                Publish
              </button>
            )}
            {p.status === "published" && (
              <button
                type="button"
                className={btn.small}
                disabled={busy || editor.dirty}
                onClick={() => changeStatus("draft", "Unpublished. It's no longer public.")}
              >
                Unpublish
              </button>
            )}
            {p.status !== "archived" && (
              <button
                type="button"
                className={btn.small}
                disabled={busy || editor.dirty}
                onClick={() => changeStatus("archived", "Archived.")}
              >
                Archive
              </button>
            )}
          </div>
          {editor.dirty && <p className="w-full text-xs text-subtle">Save your changes before changing the status.</p>}
          {(status.errors.length > 0 || status.message) && (
            <div className="w-full">
              <ActionStatus errors={status.errors} message={status.message} title="Status not changed" />
            </div>
          )}
        </section>
      )}

      <Fieldset legend="Basics">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            label="Title"
            required
            value={p.title}
            onChange={(title) => {
              set("title", title);
              if (!slugTouched) set("slug", slugify(title));
            }}
          />
          <TextField
            label="URL slug"
            required
            hint={`The page address: /projects/${p.slug || "…"}. Lowercase letters, numbers and hyphens.`}
            value={p.slug}
            onChange={(slug) => {
              setSlugTouched(true);
              set("slug", slug.toLowerCase());
            }}
          />
          <SelectField label="Category" value={p.category} options={CATEGORY_OPTIONS} onChange={(v) => set("category", v)} />
          <TextField label="Your role" required value={p.role} onChange={(v) => set("role", v)} />
          <TextField label="Organization" value={p.organization} onChange={(v) => set("organization", v || undefined)} />
          <NumberField label="Team size" min={1} value={p.teamSize} onChange={(v) => set("teamSize", v)} />
        </div>
        <TextArea
          label="Summary"
          required
          rows={3}
          hint="One or two sentences for project cards and search results."
          value={p.summary}
          onChange={(v) => set("summary", v)}
        />
        <div className="grid gap-5 md:grid-cols-3">
          <MonthField label="Start" value={p.startDate} onChange={(v) => set("startDate", v)} />
          <MonthField label="End" hint="Leave empty for “Present”." value={p.endDate} onChange={(v) => set("endDate", v || undefined)} />
          <TextField
            label="Date label (optional)"
            hint="Replaces the dates, e.g. “2026 – 9 Feb 2027”."
            value={p.dateLabel}
            onChange={(v) => set("dateLabel", v || undefined)}
          />
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <ListField label="Tools & technologies" value={p.technologies} onChange={(v) => set("technologies", v)} />
          <ListField label="Highlights" hint="Short proof points shown on cards. One per line." value={p.highlights} onChange={(v) => set("highlights", v)} />
        </div>
        <div className="space-y-4">
          <CheckboxField
            label="Featured on the home page"
            hint="QA projects only. If none are featured, the first three QA projects are shown."
            checked={p.featured}
            onChange={(v) => set("featured", v)}
          />
          <CheckboxField
            label="Confidential work"
            hint="Shows a high-level summary only: QA artifacts and the gallery are never displayed."
            checked={p.confidential}
            onChange={(v) => set("confidential", v)}
          />
        </div>
      </Fieldset>

      <Fieldset legend="Images">
        <ImageField label="Cover image" value={p.cover} media={media} onChange={(v) => set("cover", v)} />
        <Repeater
          label="Gallery"
          items={p.gallery}
          onChange={(v) => set("gallery", v)}
          newItem={() => ({ url: "", alt: "" })}
          itemTitle={(img) => img.alt || img.url.split("/").pop() || ""}
          addLabel="Add image"
          empty={p.confidential ? "Not shown: this project is confidential." : "No gallery images."}
          render={(img, update) => (
            <ImageField label="Image" value={img} media={media} caption onChange={(v) => update(v)} />
          )}
        />
      </Fieldset>

      <Fieldset legend="Case study" description="Each section appears on the project page when it has content.">
        <TextArea label="Context and user problem" rows={4} value={p.context} onChange={(v) => set("context", v)} />
        <ListField
          label={p.category === "qa" ? "Features and flows in scope" : "What I built"}
          value={p.scope}
          onChange={(v) => set("scope", v)}
        />
        <TextArea
          label={p.category === "qa" ? "Testing approach" : "Build approach"}
          rows={4}
          value={p.approach}
          onChange={(v) => set("approach", v)}
        />
        <div className="space-y-4 rounded-[var(--radius-md)] border border-line p-4">
          <CheckboxField
            label="Include a test automation section"
            checked={Boolean(p.automation)}
            onChange={(on) =>
              set("automation", on ? { tool: "", workflow: "", verifies: "", complement: "" } : undefined)
            }
          />
          {p.automation && (
            <div className="grid gap-5 md:grid-cols-2">
              <TextField
                label="Tool"
                required
                value={p.automation.tool}
                onChange={(tool) => set("automation", { ...p.automation!, tool })}
              />
              <TextArea
                label="Workflow automated"
                rows={2}
                value={p.automation.workflow}
                onChange={(workflow) => set("automation", { ...p.automation!, workflow })}
              />
              <TextArea
                label="What it verifies"
                rows={2}
                value={p.automation.verifies}
                onChange={(verifies) => set("automation", { ...p.automation!, verifies })}
              />
              <TextArea
                label="How it complements manual testing"
                rows={2}
                value={p.automation.complement}
                onChange={(complement) => set("automation", { ...p.automation!, complement })}
              />
            </div>
          )}
        </div>
        <TextArea
          label="Fix verification / regression"
          rows={3}
          value={p.verification}
          onChange={(v) => set("verification", v || undefined)}
        />
        {p.category === "web" && (
          <TextArea
            label="How this informs my testing"
            rows={3}
            value={p.qaRelevance}
            onChange={(v) => set("qaRelevance", v || undefined)}
          />
        )}
        <TextArea label="Outcome" rows={3} value={p.outcome} onChange={(v) => set("outcome", v)} />
        <TextArea label="What I learned" rows={3} value={p.learnings} onChange={(v) => set("learnings", v)} />
      </Fieldset>

      <Fieldset
        legend="QA artifacts"
        description={
          p.confidential
            ? "This project is confidential, so artifacts are never shown publicly."
            : "Only artifacts marked as sanitized are shown publicly."
        }
      >
        <Repeater<QAArtifact>
          label="Artifacts"
          items={p.qaArtifacts}
          onChange={(v) => set("qaArtifacts", v)}
          newItem={emptyArtifact}
          itemTitle={(a) => `${a.title}${a.sanitized ? "" : " (hidden: not sanitized)"}`}
          addLabel="Add artifact"
          empty="No artifacts yet."
          render={(a, update) => (
            <>
              <div className="grid gap-5 md:grid-cols-2">
                <SelectField label="Type" value={a.type} options={ARTIFACT_TYPES} onChange={(type) => update({ type })} />
                <TextField label="Title" required value={a.title} onChange={(title) => update({ title })} />
              </div>
              <TextArea label="Description" rows={2} value={a.description} onChange={(description) => update({ description })} />
              <ListField label="Steps" value={a.steps} onChange={(steps) => update({ steps })} />
              <div className="grid gap-5 md:grid-cols-2">
                <TextArea label="Expected result" rows={2} value={a.expected} onChange={(v) => update({ expected: v || undefined })} />
                <TextArea label="Actual result" rows={2} value={a.actual} onChange={(v) => update({ actual: v || undefined })} />
                <SelectField
                  label="Severity (defects)"
                  value={a.severity ?? ""}
                  options={SEVERITIES}
                  onChange={(v) => update({ severity: v || undefined })}
                />
                <TextField label="Attachment URL" type="url" value={a.attachmentUrl} onChange={(v) => update({ attachmentUrl: v || undefined })} />
                <TextField label="External link" type="url" value={a.link} onChange={(v) => update({ link: v || undefined })} />
              </div>
              <CheckboxField
                label="Sanitized — safe to publish"
                hint="Confirm it contains no personal, client, government or internal data, credentials or unreleased details."
                checked={a.sanitized}
                onChange={(sanitized) => update({ sanitized })}
              />
            </>
          )}
        />
      </Fieldset>

      <Fieldset legend="Links">
        <Repeater<LinkRef>
          label="Links (live site, repository, write-up…)"
          items={p.links}
          onChange={(v) => set("links", v)}
          newItem={() => ({ label: "", url: "" })}
          itemTitle={(l) => l.label}
          addLabel="Add link"
          empty="No links."
          render={(l, update) => (
            <div className="grid gap-5 md:grid-cols-2">
              <TextField label="Label" required value={l.label} onChange={(label) => update({ label })} />
              <TextField label="URL" type="url" required value={l.url} onChange={(url) => update({ url })} />
            </div>
          )}
        />
      </Fieldset>

      <Fieldset legend="Search and sharing" description="Optional. By default the title and summary are used.">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            label="Search title"
            value={p.seo?.title}
            onChange={(title) => set("seo", { ...p.seo, title: title || undefined })}
          />
          <TextArea
            label="Search description"
            rows={2}
            value={p.seo?.description}
            onChange={(description) => set("seo", { ...p.seo, description: description || undefined })}
          />
        </div>
      </Fieldset>

      <SaveBar dirty={editor.dirty} pending={save.pending} onSave={onSave} state={save}>
        {!isNew && (
          <ConfirmButton
            label="Delete"
            title="Delete this project permanently?"
            confirmLabel="Delete permanently"
            disabled={busy}
            onConfirm={() =>
              remove.run(() => deleteProject(project.id), {
                onSuccess: () => {
                  editor.markSaved();
                  router.replace("/admin/projects");
                },
              })
            }
          >
            “{project.title}” will be removed from the CMS and the public site. This can&apos;t be undone. To hide it but
            keep it, use Archive instead.
          </ConfirmButton>
        )}
      </SaveBar>
      <ActionStatus errors={remove.errors} message={null} />
    </div>
  );
}
