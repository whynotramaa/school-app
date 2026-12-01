"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Banner, Button, Card, EmptyState, Select } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { useAction } from "@/components/kit/use-action";
import type { Status } from "@campus/core/attendance";
import { exportStaffAttendance, saveStaffAttendance } from "../actions";

type Row = { staffId: string; name: string; designation: string | null; status: Status; checkInAt: string };

const OPTIONS = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "late", label: "Late" },
  { value: "leave", label: "On leave" },
];

export function StaffAttendanceClient({ on, saved, rows: initial }: { on: string; saved: boolean; rows: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const save = useAction(saveStaffAttendance, { success: "Staff attendance saved", onSuccess: () => router.refresh() });

  function patch(staffId: string, change: Partial<Row>) {
    setRows((all) => all.map((r) => (r.staffId === staffId ? { ...r, ...change } : r)));
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-5">
        <BsDateField name="on" label="Date" defaultValue={on} required onChange={(iso) => router.push(`/app/attendance/staff?on=${iso}`)} className="w-64" />
        {saved && <div className="ml-auto"><ExportButton action={() => exportStaffAttendance({ on })} filename={`staff-attendance-${on}`} /></div>}
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState module="attendance" title="No staff yet" body="Add staff from the Staff page, then record who is in each day." />
        </Card>
      ) : (
        <>
          <Banner tone="info">Approved leave is filled in for you. Everyone else starts as present.</Banner>
          <ul className="cp-card flex flex-col p-0">
            {rows.map((r, i) => (
              <li key={r.staffId} className={`flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 sm:px-6 ${i ? "border-t border-line" : ""}`}>
                <Avatar name={r.name} size={40} />
                <div className="min-w-48 flex-1">
                  <div className="label1">{r.name}</div>
                  {r.designation && <div className="body3 text-ink-3">{r.designation}</div>}
                </div>
                <Select aria-label={`Status for ${r.name}`} value={r.status} onChange={(e) => patch(r.staffId, { status: e.target.value as Status })} options={OPTIONS} className="w-40" />
                <input
                  type="time"
                  aria-label={`Check in time for ${r.name}`}
                  value={r.checkInAt}
                  onChange={(e) => patch(r.staffId, { checkInAt: e.target.value })}
                  className="cp-num h-11 w-36 rounded-xl border border-line-2 bg-transparent px-3 text-ink"
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button loading={save.pending} onClick={() => save.run({ on, rows: rows.map(({ staffId, status, checkInAt }) => ({ staffId, status, checkInAt })) })}>
              Save attendance
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
