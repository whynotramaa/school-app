"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Banner, Button, Card, EmptyState, Select, StatusPill } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import type { Status } from "@campus/core/attendance";
import { submitAttendance } from "./actions";

type Row = { id: string; name: string; rollNo: number | null; status: Status };
type Option = { value: string; label: string };

const ORDER: Status[] = ["present", "absent", "late"];
const KEYS: Record<string, Status> = { p: "present", a: "absent", l: "late" };
const TINT: Record<Status, string> = { present: "", absent: "bg-error-tint", late: "bg-warning-tint", leave: "bg-brand-tint" };

type Props = {
  sectionId: string;
  on: string;
  periodId: string | null;
  sections: Option[];
  periods: Option[];
  periodWise: boolean;
  submitted: boolean;
  notice: string | null;
  rows: Row[];
};

export function RollCall({ sectionId, on, periodId, sections, periods, periodWise, submitted, notice, rows }: Props) {
  const router = useRouter();
  const [marks, setMarks] = useState(() => Object.fromEntries(rows.map((r) => [r.id, r.status])) as Record<string, Status>);
  const [cursor, setCursor] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const lastTap = useRef({ id: "", at: 0 });
  const save = useAction(submitAttendance, {
    success: (data) => (data.absent ? `Attendance saved. ${data.absent} guardian alert${data.absent === 1 ? "" : "s"} queued` : "Attendance saved"),
    onSuccess: () => router.refresh(),
  });

  const counts = useMemo(() => ORDER.map((s) => [s, rows.filter((r) => marks[r.id] === s).length] as const), [rows, marks]);
  const onLeave = rows.filter((r) => marks[r.id] === "leave").length;

  function go(next: { section?: string; on?: string; period?: string }) {
    const params = new URLSearchParams({ section: next.section ?? sectionId, on: next.on ?? on });
    const period = next.section ? "" : (next.period ?? periodId ?? "");
    if (period) params.set("period", period);
    router.push(`/app/attendance?${params}`);
  }

  function set(id: string, status: Status) {
    setMarks((m) => ({ ...m, [id]: status }));
  }

  function tap(id: string, double: boolean) {
    const now = marks[id];
    if (now === "leave") return;
    set(id, double ? (now === "late" ? "absent" : "late") : now === "present" ? "absent" : "present");
  }

  function move(to: number) {
    const next = Math.min(Math.max(to, 0), rows.length - 1);
    setCursor(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !rows.length) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, button, [role=dialog], [role=menu]")) return;
      const row = rows[cursor];
      if (e.key === "ArrowDown") move(cursor + 1);
      else if (e.key === "ArrowUp") move(cursor - 1);
      else if (e.key === " " || e.key === "Enter") tap(row.id, false);
      else if (KEYS[e.key.toLowerCase()]) {
        set(row.id, KEYS[e.key.toLowerCase()]);
        move(cursor + 1);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const controls = (
    <div className="flex flex-wrap items-start gap-5">
      <Select aria-label="Section" label="Section" value={sectionId} onChange={(e) => go({ section: e.target.value })} options={sections} className="w-48" />
      <BsDateField name="on" label="Date" defaultValue={on} required onChange={(iso) => go({ on: iso })} className="w-64" />
      {periodWise && periods.length > 0 && <Select aria-label="Period" label="Period" value={periodId ?? ""} onChange={(e) => go({ period: e.target.value })} options={periods} className="w-64" />}
    </div>
  );

  if (periodWise && !periodId) {
    return (
      <div className="flex flex-col gap-8">
        {controls}
        <Card>
          <EmptyState module="attendance" title="No periods this day" body="This section has no timetable periods on the chosen day that you can take attendance for." />
        </Card>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="flex flex-col gap-8">
        {controls}
        <Card>
          <EmptyState module="attendance" title="No students in this section" body="Add students to this section from the student list, then come back to take attendance." />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {controls}
      {notice && <Banner tone="info">{notice}</Banner>}
      {submitted && <Banner tone="info">Attendance is already saved for this {periodWise ? "period" : "day"}. Changes you make are logged.</Banner>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {counts.map(([s, n]) => (
            <li key={s} className="flex items-center gap-2">
              <StatusPill status={s} />
              <span className="cp-num label1">{n}</span>
            </li>
          ))}
          {onLeave > 0 && <li className="flex items-center gap-2"><StatusPill status="leave" /><span className="cp-num label1">{onLeave}</span></li>}
        </ul>
        <Button variant="secondary" onClick={() => setMarks(Object.fromEntries(rows.map((r) => [r.id, r.status === "leave" ? "leave" : "present"])) as Record<string, Status>)}>Mark everyone present</Button>
      </div>
      <ul ref={list} className="cp-card flex flex-col p-0" aria-label="Students">
        {rows.map((r, i) => (
          <li
            key={r.id}
            onClick={() => setCursor(i)}
            onPointerUp={(e) => {
              if (e.pointerType === "mouse" && e.button !== 0) return;
              setCursor(i);
              const now = Date.now();
              const double = lastTap.current.id === r.id && now - lastTap.current.at < 350;
              lastTap.current = double ? { id: "", at: 0 } : { id: r.id, at: now };
              tap(r.id, double);
            }}
            className={`flex min-h-16 cursor-pointer items-center gap-4 px-5 py-3 select-none sm:px-6 ${i ? "border-t border-line" : ""} ${TINT[marks[r.id]]} ${i === cursor ? "outline-2 -outline-offset-2 outline-brand" : ""}`}
          >
            <span className="cp-num body2 w-8 text-ink-3">{r.rollNo ?? ""}</span>
            <Avatar name={r.name} size={40} />
            <span className="label1 min-w-0 flex-1 truncate">{r.name}</span>
            <StatusPill status={marks[r.id]}>{marks[r.id] === "leave" ? "On approved leave" : undefined}</StatusPill>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="body3 text-ink-3">Tap to flip present and absent. Double tap to mark late. Keys: arrows move, P, A, L, space flips. Leave comes from approved leave requests.</p>
        <Button size="lg" loading={save.pending} onClick={() => save.run({ sectionId, on, periodId, marks: rows.map((r) => ({ studentId: r.id, status: marks[r.id] })) })}>
          {submitted ? "Update attendance" : "Submit attendance"}
        </Button>
      </div>
    </div>
  );
}
