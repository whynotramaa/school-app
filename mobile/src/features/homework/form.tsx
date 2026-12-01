import { useState } from "react";
import { addDays, todayIso } from "@campus/core/bs";
import { asFile } from "~/lib/rpc";
import { AttachmentField, DateField, FormSheet, Select, TextField, useForm, type Attachment, type Option } from "~/ui";

type Row = { id: string; sectionId: string; subjectId: string; title: string; body: string | null; dueOn: string; attachments: { key: string; name: string }[] };

export function HomeworkSheet({ row, sections, subjectsBySection, onClose }: { row: Row | null; sections: Option[]; subjectsBySection: Record<string, Option[]>; onClose: () => void }) {
  const first = row?.sectionId ?? sections[0]?.value ?? "";
  const f = useForm({ sectionId: first, subjectId: row?.subjectId ?? subjectsBySection[first]?.[0]?.value ?? "", title: row?.title ?? "", body: row?.body ?? "", dueOn: row?.dueOn ?? addDays(todayIso(), 1) });
  const [items, setItems] = useState<Attachment[]>(row?.attachments ?? []);
  const subjects = subjectsBySection[f.values.sectionId] ?? [];
  return (
    <FormSheet
      open
      onClose={onClose}
      title={row ? "Edit homework" : "Post homework"}
      description="Guardians of the section get an email."
      submitLabel={row ? "Save changes" : "Post homework"}
      success={row ? "Homework updated" : "Homework posted"}
      action="homework.saveHomework"
      input={() => ({ id: row?.id ?? "", ...f.values, keep: items.flatMap((i) => (i.key ? [i.key] : [])), files: items.flatMap((i) => (i.upload ? [asFile(i.upload)] : [])) })}
    >
      {(errors) => (
        <>
          <Select label="Section" value={f.values.sectionId} options={sections} onChange={(v) => f.setValues((x) => ({ ...x, sectionId: v, subjectId: subjectsBySection[v]?.[0]?.value ?? "" }))} error={errors.sectionId} />
          <Select label="Subject" value={f.values.subjectId} options={subjects} onChange={(v) => f.set("subjectId", v)} error={errors.subjectId} />
          <TextField label="Title" placeholder="Chapter 4 exercises" {...f.text("title")} error={errors.title} required />
          <TextField label="Instructions" placeholder="Solve questions 1 to 10 on page 52." {...f.text("body")} multiline error={errors.body} />
          <DateField label="Due date" value={f.values.dueOn} onChange={(v) => f.set("dueOn", v)} error={errors.dueOn} required />
          <AttachmentField items={items} onChange={setItems} error={errors.files} />
        </>
      )}
    </FormSheet>
  );
}
