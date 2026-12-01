"use client";

import { useMemo, useState } from "react";
import { Button, Checkbox, EmptyState, SegmentedControl, Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { removeSubject, saveSubject, setGradeSubjects } from "../actions";

type Subject = { id: string; name: string; code: string | null; creditHours: number | null; theoryFull: number; practicalFull: number };
type Link = { gradeId: string; subjectId: string; streamId: string | null; electiveGroup: string | null };

export function SubjectsClient({ subjects, grades, streams, links }: { subjects: Subject[]; grades: { id: string; name: string; plusTwo: boolean }[]; streams: { id: string; name: string }[]; links: Link[] }) {
  const [tab, setTab] = useState("plan");
  const [editing, setEditing] = useState<Subject | "new" | null>(null);
  const subject = editing === "new" ? null : editing;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl label="View" value={tab} onChange={setTab} options={[{ value: "plan", label: "By grade" }, { value: "list", label: `All subjects (${subjects.length})` }]} />
        <Button icon="plus" onClick={() => setEditing("new")}>Add subject</Button>
      </div>

      {subjects.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="homework" title="No subjects yet" body="Add the subjects you teach, then choose which ones each grade takes." action={<Button icon="plus" onClick={() => setEditing("new")}>Add subject</Button>} />
        </div>
      ) : tab === "list" ? (
        <div className="cp-table-wrap">
          <table className="cp-table">
            <thead><tr><th>Subject</th><th>Code</th><th className="is-num">Credit hours</th><th className="is-num">Theory</th><th className="is-num">Practical</th><th style={{ width: 56 }} /></tr></thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.name}</td>
                  <td className="text-ink-2">{s.code ?? "—"}</td>
                  <td className="is-num">{s.creditHours ?? "—"}</td>
                  <td className="is-num">{s.theoryFull}</td>
                  <td className="is-num">{s.practicalFull || "—"}</td>
                  <td><RowMenu label={s.name} onEdit={() => setEditing(s)} remove={{ action: removeSubject, id: s.id, what: "Subject" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <GradePlan subjects={subjects} grades={grades} streams={streams} links={links} />
      )}

      <FormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={subject ? "Edit subject" : "Add subject"} submitLabel="Save subject" success="Subject saved" action={saveSubject}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={subject?.id ?? ""} />
            <div className="grid grid-cols-[1fr_120px] gap-4">
              <TextField name="name" label="Name" placeholder="Compulsory Mathematics" defaultValue={subject?.name} error={errors.name} required />
              <TextField name="code" label="Code" placeholder="MTH" defaultValue={subject?.code ?? ""} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <TextField name="theoryFull" label="Theory full marks" inputMode="numeric" defaultValue={subject?.theoryFull ?? 75} error={errors.theoryFull} />
              <TextField name="practicalFull" label="Practical full marks" inputMode="numeric" defaultValue={subject?.practicalFull ?? 25} error={errors.practicalFull} />
              <TextField name="creditHours" label="Credit hours" inputMode="decimal" defaultValue={subject?.creditHours ?? ""} error={errors.creditHours} />
            </div>
          </>
        )}
      </FormDialog>
    </div>
  );
}

function GradePlan({ subjects, grades, streams, links }: { subjects: Subject[]; grades: { id: string; name: string; plusTwo: boolean }[]; streams: { id: string; name: string }[]; links: Link[] }) {
  const [gradeId, setGradeId] = useState(grades[0]?.id ?? "");
  const grade = grades.find((g) => g.id === gradeId);
  const [streamId, setStreamId] = useState(streams[0]?.id ?? "");
  const activeStream = grade?.plusTwo ? streamId : null;

  const initial = useMemo(
    () => new Map(links.filter((l) => l.gradeId === gradeId && (l.streamId ?? null) === (activeStream || null)).map((l) => [l.subjectId, l.electiveGroup ?? ""])),
    [links, gradeId, activeStream],
  );
  const [draft, setDraft] = useState<Map<string, string> | null>(null);
  const picked = draft ?? initial;
  const save = useAction(setGradeSubjects, { success: "Subjects saved", onSuccess: () => setDraft(null) });

  function toggle(id: string) {
    const next = new Map(picked);
    if (next.has(id)) next.delete(id);
    else next.set(id, "");
    setDraft(next);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <nav className="cp-card flex max-h-[70vh] flex-col overflow-y-auto p-2" aria-label="Grades">
        {grades.map((g) => (
          <button key={g.id} type="button" onClick={() => { setGradeId(g.id); setDraft(null); }} className={`cp-side__item ${g.id === gradeId ? "is-active" : ""}`}>
            <span className="flex-1">{g.name}</span>
            <span className="body3 cp-num text-ink-3">{links.filter((l) => l.gradeId === g.id).length || ""}</span>
          </button>
        ))}
      </nav>
      <section className="cp-card p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <h2 className="title2 flex-1">{grade?.name}</h2>
          {grade?.plusTwo && streams.length > 0 && (
            <Select aria-label="Stream" value={streamId} onChange={(e) => { setStreamId(e.target.value); setDraft(null); }} options={streams.map((s) => ({ value: s.id, label: s.name }))} className="w-48" />
          )}
          <Button
            loading={save.pending}
            disabled={!draft}
            onClick={() => save.run({ gradeId, streamId: activeStream, entries: [...picked].map(([subjectId, electiveGroup]) => ({ subjectId, electiveGroup })) })}
          >
            Save subjects
          </Button>
        </div>
        <ul>
          {subjects.map((s) => (
            <li key={s.id} className="flex items-center gap-3 border-b border-line px-4 py-2 last:border-0">
              <Checkbox label={s.name} description={`${s.theoryFull}${s.practicalFull ? ` + ${s.practicalFull} practical` : ""} marks`} checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
              {picked.has(s.id) && grade?.plusTwo && (
                <input
                  aria-label={`Elective group for ${s.name}`}
                  placeholder="Compulsory"
                  value={picked.get(s.id)}
                  onChange={(e) => setDraft(new Map(picked).set(s.id, e.target.value))}
                  className="body3 ml-auto h-8 w-40 rounded-lg border border-line-2 bg-transparent px-2.5 outline-none focus:border-brand"
                />
              )}
            </li>
          ))}
        </ul>
        {grade?.plusTwo && <p className="body3 border-t border-line px-5 py-3.5 text-ink-2">Leave the group blank for compulsory subjects. Subjects with the same group name are electives a student picks one of.</p>}
      </section>
    </div>
  );
}
