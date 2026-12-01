"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Chip, EmptyState, FileDrop, Select, Tag, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { Dialog } from "@/components/kit/dialog";
import { ExportButton } from "@/components/kit/export-button";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { addDays, formatBs, todayIso } from "@campus/core/bs";
import { exportHomework, removeHomework, saveHomework } from "./actions";

type Attachment = { key: string; name: string };
type Row = {
  id: string;
  sectionId: string;
  subjectId: string;
  section: string;
  subject: string;
  teacher: string | null;
  title: string;
  body: string | null;
  dueOn: string;
  attachments: Attachment[];
  readCount: number;
  guardianCount: number;
  canEdit: boolean;
};
type Option = { value: string; label: string };
type Item = { key?: string; file?: File; name: string; size: string };

const size = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function HomeworkClient({ rows, sections, subjectsBySection }: { rows: Row[]; sections: Option[]; subjectsBySection: Record<string, Option[]> }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [upcoming, setUpcoming] = useState(true);
  const today = todayIso();
  useNewShortcut(() => setEditing("new"), sections.length > 0);

  const shown = useMemo(() => rows.filter((r) => (upcoming ? r.dueOn >= today : r.dueOn < today)), [rows, upcoming, today]);
  const groups = useMemo(() => {
    const byDay = new Map<string, Row[]>();
    for (const r of shown) byDay.set(r.dueOn, [...(byDay.get(r.dueOn) ?? []), r]);
    return [...byDay].sort(([a], [b]) => (upcoming ? a.localeCompare(b) : b.localeCompare(a)));
  }, [shown, upcoming]);

  const post = <Button icon="plus" onClick={() => setEditing("new")} disabled={sections.length === 0}>Post homework</Button>;

  if (sections.length === 0) {
    return (
      <Card>
        <EmptyState module="homework" title="No classes to set homework for" body="Homework is posted for the sections and subjects you teach. Ask the office to assign you in setup." />
      </Card>
    );
  }

  if (rows.length === 0) {
    return (
      <>
        <Card>
          <EmptyState module="homework" title="No homework yet" body="Post homework with a due date and files. Parents get an email and see it in the app." action={post} />
        </Card>
        {editing && <HomeworkDialog row={editing === "new" ? null : editing} sections={sections} subjectsBySection={subjectsBySection} onClose={() => setEditing(null)} />}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="cp-chips">
          <Chip selected={upcoming} onClick={() => setUpcoming(true)}>Due soon</Chip>
          <Chip selected={!upcoming} onClick={() => setUpcoming(false)}>Past</Chip>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton action={() => exportHomework(undefined)} filename="homework" />
          {post}
        </div>
      </div>
      {groups.length === 0 && (
        <Card>
          <EmptyState module="homework" title={upcoming ? "Nothing due" : "No past homework"} body={upcoming ? "Homework with a due date from today on shows here." : "Homework past its due date moves here."} />
        </Card>
      )}
      {groups.map(([day, items]) => (
        <section key={day}>
          <h2 className="title3 mb-3">
            {formatBs(day)}
            <span className="body3 ml-3 text-ink-3">{day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : ""}</span>
          </h2>
          <ul className="flex flex-col gap-3">
            {items.map((r) => (
              <li key={r.id} className="cp-card flex cursor-pointer flex-wrap items-center gap-x-6 gap-y-3 hover:bg-hover" onClick={() => router.push(`/app/homework/${r.id}`)}>
                <div className="min-w-48 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Tag module="homework">{r.subject}</Tag>
                    <span className="body3 text-ink-2">{r.section}</span>
                  </div>
                  <div className="label1">{r.title}</div>
                  {r.teacher && <div className="body3 mt-1 text-ink-3">{r.teacher}</div>}
                </div>
                <div className="body3 text-ink-2">{r.attachments.length ? `${r.attachments.length} file${r.attachments.length > 1 ? "s" : ""}` : "No files"}</div>
                <div className="body3 cp-num w-28 text-ink-2">{r.readCount} of {r.guardianCount} read</div>
                {r.canEdit && <RowMenu label={r.title} onEdit={() => setEditing(r)} remove={{ action: removeHomework, id: r.id, what: "Homework" }} />}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {editing && <HomeworkDialog row={editing === "new" ? null : editing} sections={sections} subjectsBySection={subjectsBySection} onClose={() => setEditing(null)} />}
    </div>
  );
}

function HomeworkDialog({ row, sections, subjectsBySection, onClose }: { row: Row | null; sections: Option[]; subjectsBySection: Record<string, Option[]>; onClose: () => void }) {
  const [sectionId, setSectionId] = useState(row?.sectionId ?? sections[0].value);
  const [subjectId, setSubjectId] = useState(row?.subjectId ?? subjectsBySection[sectionId]?.[0]?.value ?? "");
  const [dueOn, setDueOn] = useState(row?.dueOn ?? addDays(todayIso(), 1));
  const [items, setItems] = useState<Item[]>((row?.attachments ?? []).map((a) => ({ key: a.key, name: a.name, size: "Attached" })));
  const { run, pending, errors } = useAction(saveHomework, { success: row ? "Homework updated" : "Homework posted and parents emailed", onSuccess: onClose });
  const subjects = subjectsBySection[sectionId] ?? [];

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={row ? "Edit homework" : "Post homework"}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="homework-form" loading={pending}>{row ? "Save changes" : "Post homework"}</Button>
        </>
      }
    >
      <form
        id="homework-form"
        className="web flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run({
            id: row?.id,
            sectionId,
            subjectId,
            title: String(data.get("title")),
            body: String(data.get("body")),
            dueOn,
            keep: items.flatMap((i) => (i.key ? [i.key] : [])),
            files: items.flatMap((i) => (i.file ? [i.file] : [])),
          });
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Section"
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setSubjectId(subjectsBySection[e.target.value]?.[0]?.value ?? "");
            }}
            options={sections}
            error={errors.sectionId}
          />
          <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} options={subjects} error={errors.subjectId} />
        </div>
        <TextField name="title" label="Title" placeholder="Chapter 4 exercises" defaultValue={row?.title} error={errors.title} required autoFocus />
        <TextArea name="body" label="Instructions" placeholder="Solve questions 1 to 10 on page 52 and bring your notebook." defaultValue={row?.body ?? ""} error={errors.body} />
        <BsDateField name="dueOn" label="Due date" defaultValue={dueOn} onChange={setDueOn} required error={errors.dueOn} />
        <FileDrop
          label="Add files"
          hint="PDF or images, up to 10 MB each"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          multiple
          files={items.map((i) => ({ name: i.name, size: i.size }))}
          onFiles={(files) => setItems((cur) => [...cur, ...files.map((f) => ({ file: f, name: f.name, size: size(f.size) }))])}
          onRemove={(i) => setItems((cur) => cur.filter((_, j) => j !== i))}
        />
        {errors.files && <p className="body3 text-error-text">{errors.files}</p>}
      </form>
    </Dialog>
  );
}
