"use client";

import { saveProfile } from "@/lib/admin/actions";
import type { MediaItem, SiteProfile } from "@/lib/types";
import { btn } from "@/lib/ui";
import { ListField, MonthField, TextArea, TextField } from "./fields";
import { ImageField, UploadButton } from "./media-fields";
import { Fieldset, SaveBar, useAction, useEditor } from "./ui";

const thisMonth = () => new Date().toISOString().slice(0, 7);

export function ProfileEditor({ profile, media }: { profile: SiteProfile; media: MediaItem[] }) {
  const editor = useEditor(profile);
  const save = useAction();
  const p = editor.value;
  const set = editor.set;
  const pdfs = media.filter((m) => m.contentType === "application/pdf");

  return (
    <div className="space-y-10">
      <Fieldset legend="Home page">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField label="Name" required value={p.name} onChange={(v) => set("name", v)} />
          <TextField label="Location" required value={p.location} onChange={(v) => set("location", v)} />
          <TextField
            label="Headline"
            required
            hint="The main heading, e.g. “Quality Assurance / Software Test Engineer”."
            value={p.headline}
            onChange={(v) => set("headline", v)}
          />
          <TextField
            label="Underlined part of the headline"
            hint={
              p.headlineHighlight && !p.headline.includes(p.headlineHighlight)
                ? "⚠ Not found in the headline, so nothing will be underlined."
                : "Must match part of the headline exactly. Leave empty for no underline."
            }
            value={p.headlineHighlight}
            onChange={(v) => set("headlineHighlight", v)}
          />
        </div>
        <TextArea label="Introduction" required rows={3} value={p.positioning} onChange={(v) => set("positioning", v)} />
        <TextField
          label="Current status"
          hint="One line under the photo, e.g. “Currently Test Engineer Intern at …”. Leave empty to hide it."
          value={p.currentStatus}
          onChange={(v) => set("currentStatus", v)}
        />
        <ListField
          label="Evidence strip"
          hint="Short proof points shown under the hero (about four). One per line."
          value={p.evidence}
          onChange={(v) => set("evidence", v)}
        />
        <ImageField label="Photo" value={p.photo} media={media} onChange={(v) => set("photo", v)} />
      </Fieldset>

      <Fieldset legend="About and resume">
        <TextArea
          label="Resume summary"
          required
          rows={3}
          hint="Shown at the top of the Resume page."
          value={p.supportingMessage}
          onChange={(v) => set("supportingMessage", v)}
        />
        <ListField label="Bio" required paragraphs rows={6} value={p.bio} onChange={(v) => set("bio", v)} />
        <ListField
          label="Why development experience supports my QA work"
          paragraphs
          rows={5}
          value={p.whyDevSupportsQa}
          onChange={(v) => set("whyDevSupportsQa", v)}
        />
        <ListField label="How I work" rows={4} value={p.workStyle} onChange={(v) => set("workStyle", v)} />
        <TextField
          label="Availability"
          required
          hint="e.g. “Open to QA / Software Test Engineer roles from February 2027”."
          value={p.availability}
          onChange={(v) => set("availability", v)}
        />
      </Fieldset>

      <Fieldset legend="Contact and CV">
        <div className="grid gap-5 md:grid-cols-2">
          <TextField
            label="Email"
            type="email"
            required
            hint="Shown with spam protection: it isn't in the page source as plain text."
            value={p.email}
            onChange={(v) => set("email", v)}
          />
          <TextField label="LinkedIn URL" type="url" required value={p.linkedin} onChange={(v) => set("linkedin", v)} />
          <TextField label="GitHub URL" type="url" required value={p.github} onChange={(v) => set("github", v)} />
        </div>
        <div className="space-y-4 rounded-[var(--radius-md)] border border-line p-4">
          <p className="text-sm font-medium">CV (PDF)</p>
          <div className="flex flex-wrap items-center gap-3">
            <UploadButton
              accept="pdf"
              label="Upload new CV"
              onUploaded={(f) => editor.replace((prev) => ({ ...prev, cvUrl: f.url, cvUpdated: thisMonth() }))}
            />
            <a href={p.cvUrl} target="_blank" rel="noopener noreferrer" className={btn.small}>
              Open current CV ↗
            </a>
          </div>
          {pdfs.length > 0 && (
            <p className="text-xs text-subtle">
              Earlier uploads are listed under Media; paste one&apos;s URL below to switch back.
            </p>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            <TextField label="CV URL" type="url" required value={p.cvUrl} onChange={(v) => set("cvUrl", v)} />
            <MonthField
              label="CV last updated"
              hint="Shown next to the download button. Set automatically on upload."
              value={p.cvUpdated}
              onChange={(v) => set("cvUpdated", v || undefined)}
            />
          </div>
        </div>
      </Fieldset>

      <Fieldset legend="Footer, search and sharing">
        <TextField label="Footer text" required value={p.footerText} onChange={(v) => set("footerText", v)} />
        <TextField
          label="Default search title"
          required
          value={p.seo.title}
          onChange={(title) => set("seo", { ...p.seo, title })}
        />
        <TextArea
          label="Default search description"
          required
          rows={2}
          hint="About 150 characters. Used by Google and link previews."
          value={p.seo.description}
          onChange={(description) => set("seo", { ...p.seo, description })}
        />
        <ImageField
          label="Social preview image (optional)"
          hint="Shown when the site is shared on LinkedIn and similar. 1200 × 630 works best."
          value={{ url: p.seo.ogImage ?? "", alt: "Social preview" }}
          media={media}
          onChange={(img) => set("seo", { ...p.seo, ogImage: img.url || undefined })}
        />
      </Fieldset>

      <SaveBar
        dirty={editor.dirty}
        pending={save.pending}
        state={save}
        onSave={() => save.run(() => saveProfile(p), { success: "Saved. The public site is updated.", onSuccess: () => editor.markSaved() })}
      />
    </div>
  );
}
