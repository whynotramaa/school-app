"use client";

import { useRouter } from "next/navigation";
import { Card, DataTable, EmptyState, SegmentedControl, Select, StatTile, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { formatBs } from "@campus/core/bs";
import { LOW_ATTENDANCE, type Status } from "@campus/core/attendance";
import { exportLowAttendance, exportSectionMonth, exportStudentMonth } from "../actions";

type Option = { value: string; label: string };
type Totals = { present: number; late: number; absent: number; leave: number; pct: number | null };
type SectionRow = Totals & { id: string; name: string; rollNo: number | null; cells: Record<string, Status> };
type Entry = { id: string; on: string; status: Status; period: string | null; subject: string | null };

export type View =
  | { kind: "section"; days: { iso: string; day: number; off: boolean }[]; rows: SectionRow[] }
  | { kind: "student"; students: Option[]; studentId: string | null; report: (Totals & { records: Entry[] }) | null }
  | { kind: "low"; rows: { studentId: string; name: string; section: string; absent: number; total: number; pct: number }[] };

const DOT: Record<Status, string> = { present: "bg-success", absent: "bg-error", late: "bg-warning", leave: "bg-brand" };
const LABEL: Record<Status, string> = { present: "Present", absent: "Absent", late: "Late", leave: "On leave" };

export function ReportsClient({ sectionId, month, sections, months, view }: { sectionId: string; month: string; sections: Option[]; months: Option[]; view: View }) {
  const router = useRouter();

  function go(next: { view?: string; section?: string; month?: string; student?: string }) {
    const params = new URLSearchParams({ view: next.view ?? view.kind, month: next.month ?? month });
    if (sectionId || next.section) params.set("section", next.section ?? sectionId);
    if (next.student) params.set("student", next.student);
    router.push(`/app/attendance/reports?${params}`);
  }

  const exportAction =
    view.kind === "section"
      ? () => exportSectionMonth({ sectionId, month })
      : view.kind === "student" && view.studentId
        ? () => exportStudentMonth({ studentId: view.studentId!, month })
        : view.kind === "low"
          ? () => exportLowAttendance({ month })
          : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-5">
        <SegmentedControl
          label="Report"
          value={view.kind}
          onChange={(v) => go({ view: v })}
          options={[
            { value: "section", label: "Section" },
            { value: "student", label: "Student" },
            { value: "low", label: "Low attendance" },
          ]}
        />
        {view.kind !== "low" && <Select aria-label="Section" label="Section" value={sectionId} onChange={(e) => go({ section: e.target.value })} options={sections} className="w-48" />}
        {view.kind === "student" && <Select aria-label="Student" label="Student" value={view.studentId ?? ""} onChange={(e) => go({ student: e.target.value })} options={view.students} className="w-64" />}
        <Select aria-label="Month" label="Month" value={month} onChange={(e) => go({ month: e.target.value })} options={months} className="w-48" />
        {exportAction && <div className="ml-auto"><ExportButton action={exportAction} filename={`attendance-${view.kind}-${month}`} /></div>}
      </div>

      {view.kind === "section" && <SectionGrid view={view} />}
      {view.kind === "student" && <StudentReport view={view} />}
      {view.kind === "low" && (
        <DataTable
          rows={view.rows}
          rowKey="studentId"
          pageSize={25}
          onRowClick={(r: (typeof view.rows)[number]) => router.push(`/app/students/${r.studentId}`)}
          empty={`Nobody is below ${LOW_ATTENDANCE}% this month.`}
          columns={[
            { key: "name", label: "Student", sortable: true },
            { key: "section", label: "Section", sortable: true },
            { key: "absent", label: "Absent", sortable: true, align: "right", render: (r: (typeof view.rows)[number]) => `${r.absent} of ${r.total}` },
            { key: "pct", label: "Attendance", sortable: true, align: "right", render: (r: (typeof view.rows)[number]) => <span className="cp-num text-error-text">{r.pct}%</span> },
          ]}
        />
      )}
    </div>
  );
}

function SectionGrid({ view }: { view: Extract<View, { kind: "section" }> }) {
  if (!view.rows.length) {
    return (
      <Card>
        <EmptyState module="attendance" title="No students to report on" body="Pick another section, or add students to this one first." />
      </Card>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {(Object.keys(DOT) as Status[]).map((s) => (
          <li key={s} className="body3 flex items-center gap-2 text-ink-2">
            <span className={`size-2.5 rounded-full ${DOT[s]}`} />
            {LABEL[s]}
          </li>
        ))}
      </ul>
      <div className="cp-card overflow-x-auto p-0">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="label2 sticky left-0 bg-bg px-5 py-3 text-ink-3">Student</th>
              {view.days.map((d) => (
                <th key={d.iso} className={`cp-num label3 px-1.5 py-3 text-center ${d.off ? "text-ink-3/50" : "text-ink-3"}`}>{d.day}</th>
              ))}
              <th className="label2 px-5 py-3 text-right text-ink-3">Attendance</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-b-0">
                <td className="label1 sticky left-0 bg-bg px-5 py-3 whitespace-nowrap">
                  <span className="cp-num body3 mr-3 inline-block w-6 text-ink-3">{r.rollNo ?? ""}</span>
                  {r.name}
                </td>
                {view.days.map((d) => (
                  <td key={d.iso} className="px-1.5 py-3 text-center">
                    {r.cells[d.iso] ? <span title={`${formatBs(d.iso)}: ${LABEL[r.cells[d.iso]]}`} className={`inline-block size-2.5 rounded-full ${DOT[r.cells[d.iso]]}`} /> : <span className={`inline-block size-1 rounded-full ${d.off ? "bg-line" : "bg-line-2"}`} />}
                  </td>
                ))}
                <td className={`cp-num label1 px-5 py-3 text-right ${r.pct !== null && r.pct < LOW_ATTENDANCE ? "text-error-text" : ""}`}>{r.pct === null ? "No data" : `${r.pct}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StudentReport({ view }: { view: Extract<View, { kind: "student" }> }) {
  if (!view.report) {
    return (
      <Card>
        <EmptyState module="attendance" title="No students in this section" body="Pick another section to see a student's attendance." />
      </Card>
    );
  }
  const { report } = view;
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-5">
        <StatTile label="Attendance" value={report.pct === null ? "No data" : `${report.pct}%`} module="attendance" />
        <StatTile label="Present" value={report.present} />
        <StatTile label="Late" value={report.late} />
        <StatTile label="Absent" value={report.absent} />
        <StatTile label="On leave" value={report.leave} />
      </div>
      <DataTable
        rows={report.records}
        pageSize={25}
        empty="Nothing was marked for this student this month."
        columns={[
          { key: "on", label: "Date", render: (r: Entry) => formatBs(r.on) },
          { key: "period", label: "Period", render: (r: Entry) => (r.period ? `${r.period}${r.subject ? ` · ${r.subject}` : ""}` : "Whole day") },
          { key: "status", label: "Status", render: (r: Entry) => <StatusPill status={r.status} /> },
        ]}
      />
    </div>
  );
}
