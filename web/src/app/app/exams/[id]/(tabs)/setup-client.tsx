"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, Card, Checkbox, EmptyState, Select, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { Confirm } from "@/components/kit/confirm";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { addExamGrades, deleteExam, exportNebInternal, lockExamSubject, publishExam, removeExamSubject, saveExam, saveExamSubject, setExamStatus } from "../../actions";
import type { ExamStatus } from "@campus/core/exams";

type Option = { value: string; label: string };
type Exam = { id: string; name: string; status: ExamStatus; termId: string | null; scaleId: string; startsOn: string | null; endsOn: string | null; publishAt: Date | null };
type Grade = { id: string; name: string; plusTwo: boolean };
type Row = { id: string; gradeId: string; name: string; theoryFull: number; practicalFull: number; heldOn: string | null; locked: boolean; hasMarks: boolean };

const STAGE_COPY: Record<ExamStatus, string> = {
  draft: "Pick the grades and check full marks. Teachers can't enter marks yet.",
  marks_open: "Teachers can enter marks for the sections they teach. Lock each subject after you review it.",
  locked: "All marks are read-only. Publish to show results and email guardians.",
  published: "Results are visible to guardians.",
};

function nepalParts(date: Date) {
  const shifted = new Date(date.getTime() + 5.75 * 3_600_000).toISOString();
  return { day: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

export function SetupClient({ exam, grades, rows, terms, scales }: { exam: Exam; grades: Grade[]; rows: Row[]; terms: Option[]; scales: Option[] }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"edit" | "grades" | "publish" | null>(null);
  const status = useAction(setExamStatus, { success: "Exam updated" });
  const remove = useAction(deleteExam, { success: "Exam deleted", onSuccess: () => router.push("/app/exams") });
  const publishedAt = exam.publishAt && nepalParts(exam.publishAt);
  const upcoming = exam.publishAt && exam.publishAt.getTime() > Date.now();
  const hasPlusTwo = rows.some((r) => grades.find((g) => g.id === r.gradeId)?.plusTwo);
  const inExam = [...new Set(rows.map((r) => r.gradeId))];
  const open = exam.status === "marks_open";
  const editable = exam.status === "draft" || open;

  return (
    <div className="flex flex-col gap-10">
      <section className="cp-card flex flex-col gap-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="title2">{exam.status === "published" && publishedAt ? `${upcoming ? "Publishes" : "Published"} on ${formatBs(publishedAt.day)}` : "Stage"}</h2>
            <p className="body2 mt-1 text-ink-2">
              {publishedAt && exam.status === "published" ? `${formatTime(publishedAt.time)}. ` : ""}
              {STAGE_COPY[exam.status]}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasPlusTwo && <ExportButton action={exportNebInternal.bind(null, { examId: exam.id })} filename={`neb-internal-marks-${exam.name}`} label="NEB internal marks" />}
            {exam.status !== "published" && <Button variant="secondary" icon="edit" onClick={() => setDialog("edit")}>Edit details</Button>}
            {exam.status === "draft" && (
              <Confirm
                danger
                title="Delete this exam"
                body="The exam and its subject list are removed. Exams with marks can't be deleted."
                confirmLabel="Delete exam"
                onConfirm={() => remove.run({ id: exam.id })}
                trigger={(show) => <Button variant="ghost" icon="trash" onClick={show}>Delete</Button>}
              />
            )}
            {exam.status === "draft" && <Button loading={status.pending} onClick={() => status.run({ id: exam.id, to: "marks_open" })}>Open marks entry</Button>}
            {open && (
              <>
                <Button variant="secondary" loading={status.pending} onClick={() => status.run({ id: exam.id, to: "draft" })}>Back to draft</Button>
                <Confirm
                  title="Lock all marks"
                  body="Teachers can no longer change marks. You can reopen marks entry later until you publish."
                  confirmLabel="Lock marks"
                  onConfirm={() => status.run({ id: exam.id, to: "locked" })}
                  trigger={(show) => <Button icon="lock" onClick={show}>Lock all marks</Button>}
                />
              </>
            )}
            {exam.status === "locked" && (
              <>
                <Button variant="secondary" loading={status.pending} onClick={() => status.run({ id: exam.id, to: "marks_open" })}>Reopen marks</Button>
                <Button onClick={() => setDialog("publish")}>Publish results</Button>
              </>
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="title2">Grades and subjects</h2>
            <p className="body2 mt-1 max-w-2xl text-ink-2">Full marks start from each subject's setup. Change them for this exam only.</p>
          </div>
          {editable && <Button icon="plus" variant="secondary" onClick={() => setDialog("grades")}>Add grades</Button>}
        </div>
        {rows.length === 0 ? (
          <Card><EmptyState module="exams" title="No grades added" body="Add the grades sitting this exam. Their subjects come in with full marks from setup." action={<Button icon="plus" onClick={() => setDialog("grades")}>Add grades</Button>} /></Card>
        ) : (
          <div className="flex flex-col gap-8">
            {grades.filter((g) => inExam.includes(g.id)).map((g) => (
              <div key={g.id}>
                <h3 className="title3 mb-3">{g.name}</h3>
                <ul className="flex flex-col gap-3">
                  {rows.filter((r) => r.gradeId === g.id).map((r) => <SubjectRow key={`${r.id}${r.theoryFull}${r.practicalFull}${r.heldOn}`} row={r} stage={exam.status} />)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {dialog === "edit" && (
        <FormDialog open onOpenChange={(o) => !o && setDialog(null)} title="Edit exam" submitLabel="Save" action={saveExam} success="Exam saved">
          {(errors) => (
            <>
              <input type="hidden" name="id" value={exam.id} />
              <TextField name="name" label="Name" defaultValue={exam.name} error={errors.name} required />
              <div className="grid gap-5 sm:grid-cols-2">
                <Select name="termId" label="Term" placeholder="No term" defaultValue={exam.termId ?? ""} options={terms} error={errors.termId} />
                <Select name="scaleId" label="Grading scale" defaultValue={exam.scaleId} options={scales} error={errors.scaleId} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <BsDateField name="startsOn" label="Starts on" defaultValue={exam.startsOn} error={errors.startsOn} />
                <BsDateField name="endsOn" label="Ends on" defaultValue={exam.endsOn} error={errors.endsOn} />
              </div>
            </>
          )}
        </FormDialog>
      )}
      {dialog === "grades" && (
        <FormDialog open onOpenChange={(o) => !o && setDialog(null)} title="Add grades" description="Subjects linked to each grade are added with their full marks." submitLabel="Add grades" action={addExamGrades} success="Grades added">
          {(errors) => (
            <>
              <input type="hidden" name="examId" value={exam.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                {grades.map((g) => <Checkbox key={g.id} name="gradeIds" value={g.id} label={g.name} defaultChecked={inExam.includes(g.id)} />)}
              </div>
              {errors.gradeIds && <p className="body3 text-error-text">{errors.gradeIds}</p>}
            </>
          )}
        </FormDialog>
      )}
      {dialog === "publish" && (
        <FormDialog open onOpenChange={(o) => !o && setDialog(null)} title="Publish results" description="Guardians get an email when results go live." submitLabel="Publish" action={publishExam} success="Results published" onDone={() => router.refresh()}>
          {(errors) => (
            <>
              <input type="hidden" name="id" value={exam.id} />
              <TextField name="publishAt" type="datetime-local" label="Publish at" hint="Leave empty to publish now. Time is Nepal time." error={errors.publishAt} />
              <Banner tone="warning">After publishing, marks can't be reopened.</Banner>
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}

function SubjectRow({ row, stage }: { row: Row; stage: ExamStatus }) {
  const save = useAction(saveExamSubject, { success: "Saved" });
  const lock = useAction(lockExamSubject);
  const remove = useAction(removeExamSubject, { success: "Subject removed" });
  const frozen = row.locked || stage === "published";
  return (
    <li className="cp-card">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          save.run({ id: row.id, theoryFull: Number(data.get("theoryFull")), practicalFull: Number(data.get("practicalFull")), heldOn: String(data.get("heldOn") ?? "") });
        }}
        className="flex flex-wrap items-end gap-5"
      >
        <div className="min-w-40 flex-1 pb-2">
          <div className="label1">{row.name}</div>
          {row.locked && <div className="body3 text-ink-3">Locked</div>}
        </div>
        <TextField name="theoryFull" type="number" min={0} max={200} label="Theory full" defaultValue={row.theoryFull} disabled={frozen} className="w-28" />
        <TextField name="practicalFull" type="number" min={0} max={200} label="Practical full" defaultValue={row.practicalFull} disabled={frozen} className="w-28" />
        <BsDateField name="heldOn" label="Exam date" defaultValue={row.heldOn} className="w-56" />
        <div className="flex items-center gap-2 pb-1">
          {!frozen && <Button type="submit" size="sm" loading={save.pending}>Save</Button>}
          {stage === "marks_open" && (
            <Button type="button" size="sm" variant="secondary" icon="lock" loading={lock.pending} onClick={() => lock.run({ id: row.id, locked: !row.locked })}>{row.locked ? "Unlock" : "Lock"}</Button>
          )}
          {!frozen && !row.hasMarks && (
            <Button type="button" size="sm" variant="ghost" icon="trash" aria-label={`Remove ${row.name}`} loading={remove.pending} onClick={() => remove.run({ id: row.id })} />
          )}
        </div>
      </form>
    </li>
  );
}
