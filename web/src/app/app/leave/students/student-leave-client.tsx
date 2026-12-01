"use client";

import { useMemo, useState } from "react";
import { Button, Card, Chip, DataTable, EmptyState, Select, StatusPill } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { formatBs, todayIso } from "@campus/core/bs";
import { decideStudentLeave, exportStudentLeaves, recordStudentLeave } from "../actions";

type Status = "waiting" | "approved" | "rejected";
type Row = { id: string; studentId: string; name: string; section: string | null; startsOn: string; endsOn: string; reason: string; status: Status; attachmentUrl: string | null; canDecide: boolean };

const FILTERS: { value: Status | "all"; label: string }[] = [
  { value: "waiting", label: "Waiting" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Declined" },
  { value: "all", label: "All" },
];

export function StudentLeaveClient({ rows, students }: { rows: Row[]; students: { value: string; label: string }[] }) {
  const [filter, setFilter] = useState<Status | "all">("waiting");
  const [recording, setRecording] = useState(false);
  const decide = useAction(decideStudentLeave, { success: "Decision saved" });
  const shown = useMemo(() => rows.filter((r) => filter === "all" || r.status === filter), [rows, filter]);

  const record = (
    <Button icon="plus" onClick={() => setRecording(true)} disabled={students.length === 0}>Record request</Button>
  );

  return (
    <div className="flex flex-col gap-6">
      {rows.length === 0 ? (
        <Card>
          <EmptyState module="attendance" title="No student leave requests" body="When a guardian asks for leave, record it here with their note. Approved leave fills in the roll call." action={record} />
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="cp-chips">
              {FILTERS.map((f) => (
                <Chip key={f.value} selected={filter === f.value} count={f.value === "all" ? rows.length : rows.filter((r) => r.status === f.value).length} onClick={() => setFilter(f.value)}>{f.label}</Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ExportButton action={() => exportStudentLeaves(undefined)} filename="student-leave" />
              {record}
            </div>
          </div>
          <DataTable
            rows={shown}
            pageSize={25}
            empty="No requests in this view."
            columns={[
              { key: "name", label: "Student", sortable: true, render: (r: Row) => <span><span className="label1 block">{r.name}</span><span className="body3 block text-ink-3">{r.section}</span></span> },
              { key: "startsOn", label: "Dates", sortable: true, render: (r: Row) => `${formatBs(r.startsOn, "short")}${r.endsOn === r.startsOn ? "" : ` to ${formatBs(r.endsOn, "short")}`}` },
              {
                key: "reason",
                label: "Reason",
                render: (r: Row) => (
                  <span>
                    {r.reason}
                    {r.attachmentUrl && <a href={r.attachmentUrl} target="_blank" rel="noreferrer" className="label2 mt-1 block text-brand-text">View attachment</a>}
                  </span>
                ),
              },
              { key: "status", label: "Status", render: (r: Row) => <StatusPill status={r.status} /> },
              {
                key: "id",
                label: "",
                align: "right",
                render: (r: Row) =>
                  r.status === "waiting" && r.canDecide && (
                    <span className="flex justify-end gap-2">
                      <Button size="sm" variant="secondary" loading={decide.pending} onClick={() => decide.run({ id: r.id, status: "rejected" })}>Decline</Button>
                      <Button size="sm" loading={decide.pending} onClick={() => decide.run({ id: r.id, status: "approved" })}>Approve</Button>
                    </span>
                  ),
              },
            ]}
          />
        </>
      )}

      {recording && (
        <FormDialog open onOpenChange={setRecording} title="Record leave request" description="Enter what the guardian asked for. The class teacher or a leader approves it." submitLabel="Save request" success="Request saved" action={recordStudentLeave}>
          {(errors) => (
            <>
              <Select name="studentId" label="Student" placeholder="Choose a student" options={students} error={errors.studentId} />
              <div className="grid gap-5 sm:grid-cols-2">
                <BsDateField name="startsOn" label="From" defaultValue={todayIso()} required error={errors.startsOn} />
                <BsDateField name="endsOn" label="To" defaultValue={todayIso()} required error={errors.endsOn} />
              </div>
              <TextArea name="reason" label="Reason" placeholder="Fever, doctor advised rest" error={errors.reason} required />
              <div className="flex flex-col gap-2">
                <label className="label2" htmlFor="leave-attachment">Attachment</label>
                <input id="leave-attachment" type="file" name="attachment" accept="application/pdf,image/png,image/jpeg,image/webp" className="body3 text-ink-2 file:mr-3 file:h-8 file:cursor-pointer file:rounded-full file:border file:border-line-2 file:bg-transparent file:px-3 file:text-xs file:font-medium file:text-ink" />
                <p className="body3 text-ink-2">Optional. A medical note or the guardian's letter, PDF or image up to 10 MB.</p>
              </div>
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
