"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Chip, DataTable, EmptyState, Select, StatusPill, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { formatBs } from "@campus/core/bs";
import { saveExam } from "./actions";
import { STATUS_LABEL, STATUS_PILL, type ExamStatus } from "@campus/core/exams";

type Row = {
  id: string;
  name: string;
  status: ExamStatus;
  term: string | null;
  startsOn: string | null;
  endsOn: string | null;
  publishAt: Date | null;
};
type Option = { value: string; label: string };

export function ExamsClient({ rows, canEdit, scales, terms }: { rows: Row[]; canEdit: boolean; scales: Option[]; terms: Option[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [status, setStatus] = useState<ExamStatus | "all">("all");

  useEffect(() => {
    if (!canEdit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setCreating(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canEdit]);

  const dialog = creating && (
    <FormDialog open onOpenChange={setCreating} title="Create exam" submitLabel="Create exam" action={saveExam} success="Exam created" onDone={(r) => router.push(`/app/exams/${r.id}`)}>
      {(errors) => (
        <>
          <TextField name="name" label="Name" placeholder="First terminal exam" error={errors.name} required />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select name="termId" label="Term" placeholder="No term" options={terms} error={errors.termId} />
            <Select name="scaleId" label="Grading scale" options={scales} error={errors.scaleId} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <BsDateField name="startsOn" label="Starts on" error={errors.startsOn} />
            <BsDateField name="endsOn" label="Ends on" error={errors.endsOn} />
          </div>
        </>
      )}
    </FormDialog>
  );

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState
          module="exams"
          title="No exams yet"
          body={canEdit ? "Create an exam, pick the grades that sit it, and open marks entry for teachers." : "Exams appear here once the coordinator opens them."}
          action={canEdit && <Button icon="plus" onClick={() => setCreating(true)}>Create exam</Button>}
        />
        {dialog}
      </div>
    );
  }

  const filtered = rows.filter((r) => status === "all" || r.status === status);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="cp-chips">
          <Chip selected={status === "all"} count={rows.length} onClick={() => setStatus("all")}>All</Chip>
          {(Object.keys(STATUS_LABEL) as ExamStatus[]).map((s) => (
            <Chip key={s} selected={status === s} count={rows.filter((r) => r.status === s).length} onClick={() => setStatus(s)}>{STATUS_LABEL[s]}</Chip>
          ))}
        </div>
        {canEdit && <Button icon="plus" onClick={() => setCreating(true)}>Create exam</Button>}
      </div>
      <DataTable
        rows={filtered}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/exams/${r.id}`)}
        empty="No exams in this view."
        columns={[
          { key: "name", label: "Exam", sortable: true, render: (r: Row) => <span className="label1">{r.name}</span> },
          { key: "term", label: "Term", render: (r: Row) => r.term ?? <span className="text-ink-3">None</span> },
          { key: "startsOn", label: "Dates", sortable: true, render: (r: Row) => (r.startsOn ? `${formatBs(r.startsOn, "short")}${r.endsOn ? ` to ${formatBs(r.endsOn, "short")}` : ""}` : <span className="text-ink-3">Not set</span>) },
          { key: "status", label: "Stage", render: (r: Row) => <StatusPill status={STATUS_PILL[r.status]}>{STATUS_LABEL[r.status]}</StatusPill> },
        ]}
      />
      {dialog}
    </div>
  );
}
