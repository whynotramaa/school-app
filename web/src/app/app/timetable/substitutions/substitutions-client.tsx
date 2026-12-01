"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, EmptyState, Select, StatusPill } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { assignSubstitute, removeSubstitution } from "../actions";

type Row = {
  slotId: string;
  period: string;
  startsAt: string;
  subject: string;
  section: string;
  absentTeacher: string | null;
  cover: { id: string; name: string } | null;
  freeStaff: { value: string; label: string }[];
};

export function SubstitutionsClient({ on, awayCount, rows }: { on: string; awayCount: number; rows: Row[] }) {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-4">
        <BsDateField name="on" label="Day" defaultValue={on} required onChange={(iso) => router.push(`/app/timetable/substitutions?on=${iso}`)} className="w-64" />
        <p className="body2 pb-2 text-ink-2">{awayCount ? `${awayCount} teacher${awayCount > 1 ? "s" : ""} away on ${formatBs(on)}` : `Everyone is in on ${formatBs(on)}`}</p>
      </div>
      {rows.length === 0 ? (
        <Card><EmptyState module="timetable" title="No classes need cover" body="When a teacher's leave is approved, their periods for that day show up here." /></Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => <CoverRow key={row.slotId} row={row} on={on} />)}
        </ul>
      )}
    </div>
  );
}

function CoverRow({ row, on }: { row: Row; on: string }) {
  const [staffId, setStaffId] = useState(row.freeStaff[0]?.value ?? "");
  const assign = useAction(assignSubstitute, { success: "Substitute assigned and notified" });
  const clear = useAction(removeSubstitution, { success: "Cover removed" });
  return (
    <li className="cp-card flex flex-wrap items-center gap-4">
      <div className="w-24">
        <div className="label1">{row.period}</div>
        <div className="body3 cp-num text-ink-3">{formatTime(row.startsAt)}</div>
      </div>
      <div className="min-w-40 flex-1">
        <div className="label1">{row.subject} · {row.section}</div>
        <div className="body3 text-ink-2">{row.absentTeacher ? `${row.absentTeacher} is away` : "Teacher away"}</div>
      </div>
      {row.cover ? (
        <div className="flex items-center gap-3">
          <StatusPill status="approved">Covered by {row.cover.name}</StatusPill>
          <Button size="sm" variant="ghost" loading={clear.pending} onClick={() => clear.run({ id: row.cover!.id })}>Change</Button>
        </div>
      ) : row.freeStaff.length ? (
        <div className="flex items-center gap-2">
          <Select aria-label="Substitute" value={staffId} onChange={(e) => setStaffId(e.target.value)} options={row.freeStaff} className="w-48" />
          <Button size="sm" loading={assign.pending} onClick={() => assign.run({ slotId: row.slotId, on, staffId, reason: null })}>Assign</Button>
        </div>
      ) : (
        <StatusPill status="overdue">No one is free</StatusPill>
      )}
    </li>
  );
}
