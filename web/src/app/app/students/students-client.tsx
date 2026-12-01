"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Chip, DataTable, EmptyState, SearchField, Select, StatusPill, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { createStudent } from "./actions";
import { GuardianFields, StudentFields, type Option } from "./student-fields";
import { STUDENT_STATUS, STUDENT_STATUSES } from "@campus/core/students";

type Row = {
  id: string;
  name: string;
  admissionNo: string;
  status: "active" | "transferred" | "left" | "alumni";
  sectionId: string | null;
  section: string | null;
  rollNo: number | null;
  guardian: string | null;
  phone: string | null;
};


export function StudentsClient({ rows, canEdit, sections, streams, houses }: { rows: Row[]; canEdit: boolean; sections: (Option & { plusTwo: boolean })[]; streams: Option[]; houses: Option[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Row["status"]>("active");
  const [sectionId, setSectionId] = useState("");
  const [creating, setCreating] = useState(false);
  const [newSection, setNewSection] = useState(sections[0]?.value ?? "");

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        r.status === status &&
        (!sectionId || r.sectionId === sectionId) &&
        (!q || r.name.toLowerCase().includes(q) || r.admissionNo.toLowerCase().includes(q) || r.phone?.includes(q) || r.guardian?.toLowerCase().includes(q)),
    );
  }, [rows, query, status, sectionId]);

  const counts = Object.fromEntries(STUDENT_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]));

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState
          module="academics"
          title="No students yet"
          body={sections.length ? "Add students one at a time, or import your whole school from an Excel sheet." : "Create grades and sections in setup first, then add students."}
          action={
            sections.length ? (
              canEdit && (
                <div className="flex flex-wrap justify-center gap-3">
                  <Button icon="plus" onClick={() => setCreating(true)}>Add student</Button>
                  <Button variant="secondary" onClick={() => router.push("/app/students/import")}>Import from Excel</Button>
                </div>
              )
            ) : (
              <Button onClick={() => router.push("/app/setup/structure")}>Set up sections</Button>
            )
          }
        />
        {creating && <CreateDialog open onOpenChange={setCreating} sections={sections} streams={streams} houses={houses} newSection={newSection} setNewSection={setNewSection} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search name, admission no. or phone" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <Select aria-label="Section" value={sectionId} onChange={(e) => setSectionId(e.target.value)} placeholder="All sections" options={sections} className="w-48" />
        {canEdit && <Button icon="plus" onClick={() => setCreating(true)}>Add student</Button>}
      </div>
      <div className="cp-chips">
        {STUDENT_STATUSES.map((s) => (
          <Chip key={s} selected={status === s} count={counts[s]} onClick={() => setStatus(s)}>{STUDENT_STATUS[s].label}</Chip>
        ))}
      </div>
      </div>
      <DataTable
        rows={filtered}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/students/${r.id}`)}
        empty={query ? `No students match “${query}”.` : "No students in this view."}
        columns={[
          {
            key: "name",
            label: "Student",
            sortable: true,
            render: (r: Row) => (
              <span className="flex items-center gap-3">
                <Avatar name={r.name} size={32} />
                <span>
                  <span className="label1 block">{r.name}</span>
                  <span className="body3 mt-0.5 block text-ink-3">{r.admissionNo}</span>
                </span>
              </span>
            ),
          },
          { key: "section", label: "Section", sortable: true, render: (r: Row) => r.section ?? <span className="text-ink-3">Not placed</span> },
          { key: "rollNo", label: "Roll", sortable: true, align: "right", width: 72 },
          {
            key: "guardian",
            label: "Guardian",
            render: (r: Row) => (
              <span>
                <span className="block">{r.guardian ?? "—"}</span>
                {r.phone && <span className="body3 cp-num text-ink-2">{r.phone}</span>}
              </span>
            ),
          },
          { key: "status", label: "Status", render: (r: Row) => <StatusPill status={STUDENT_STATUS[r.status].pill}>{STUDENT_STATUS[r.status].label}</StatusPill> },
        ]}
      />
      {creating && <CreateDialog open onOpenChange={setCreating} sections={sections} streams={streams} houses={houses} newSection={newSection} setNewSection={setNewSection} />}
    </div>
  );
}

function CreateDialog({ open, onOpenChange, sections, streams, houses, newSection, setNewSection }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sections: (Option & { plusTwo: boolean })[];
  streams: Option[];
  houses: Option[];
  newSection: string;
  setNewSection: (id: string) => void;
}) {
  const router = useRouter();
  const plusTwo = sections.find((s) => s.value === newSection)?.plusTwo;
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add student"
      submitLabel="Add student"
      wide
      action={createStudent}
      success="Student added"
      onDone={(r) => router.push(`/app/students/${r.id}${r.siblingLinked ? "?sibling=1" : ""}`)}
    >
      {(errors) => (
        <>
          <h3 className="label2 tracking-[0.06em] text-ink-3 uppercase">Student</h3>
          <StudentFields houses={houses} errors={errors} />
          <h3 className="label2 mt-4 tracking-[0.06em] text-ink-3 uppercase">Class</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            <Select name="sectionId" label="Section" value={newSection} onChange={(e) => setNewSection(e.target.value)} options={sections} error={errors.sectionId} />
            {plusTwo && <Select name="streamId" label="Stream" options={streams} />}
            <TextField name="rollNo" label="Roll no." inputMode="numeric" error={errors.rollNo} />
          </div>
          <h3 className="label2 mt-4 tracking-[0.06em] text-ink-3 uppercase">Primary guardian</h3>
          <GuardianFields errors={errors} />
        </>
      )}
    </FormDialog>
  );
}
