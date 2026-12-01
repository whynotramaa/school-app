"use client";

import { useState } from "react";
import { Button, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import type { ActionResult } from "@campus/core/result";
import { removeHouse, removeLeaveType, removeRoom, saveGradingScale, saveHouse, saveLeaveType, saveRoom } from "../actions";

type Room = { id: string; name: string; capacity: number | null };
type House = { id: string; name: string; color: string };
type LeaveType = { id: string; name: string; annualDays: number };
type Band = { min: number; letter: string; gpa: number; remark: string };

export function MoreClient({ rooms, houses, leaveTypes, scale }: { rooms: Room[]; houses: House[]; leaveTypes: LeaveType[]; scale?: { id: string; failBelow: number; bands: Band[] } }) {
  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <ListCard
        title="Rooms"
        empty="Add classrooms and labs to use them in timetables."
        rows={rooms.map((r) => ({ id: r.id, label: r.name, meta: r.capacity ? `${r.capacity} seats` : "" }))}
        what="Room"
        save={saveRoom}
        remove={removeRoom}
        fields={(row, errors) => {
          const room = rooms.find((r) => r.id === row?.id);
          return (
            <>
              <TextField name="name" label="Room" placeholder="Physics lab" defaultValue={room?.name} error={errors.name} required />
              <TextField name="capacity" label="Seats" inputMode="numeric" defaultValue={room?.capacity ?? ""} error={errors.capacity} />
            </>
          );
        }}
      />
      <ListCard
        title="Houses"
        empty="Houses group students for sports and events."
        rows={houses.map((h) => ({ id: h.id, label: h.name, meta: "", swatch: h.color }))}
        what="House"
        save={saveHouse}
        remove={removeHouse}
        fields={(row, errors) => {
          const house = houses.find((h) => h.id === row?.id);
          return (
            <>
              <TextField name="name" label="House" placeholder="Everest" defaultValue={house?.name} error={errors.name} required />
              <TextField name="color" type="color" label="Colour" defaultValue={house?.color ?? "#0b70d5"} error={errors.color} />
            </>
          );
        }}
      />
      <ListCard
        title="Staff leave types"
        empty="Add the leave your staff can take each year."
        rows={leaveTypes.map((l) => ({ id: l.id, label: l.name, meta: `${l.annualDays} days a year` }))}
        what="Leave type"
        save={saveLeaveType}
        remove={removeLeaveType}
        fields={(row, errors) => {
          const type = leaveTypes.find((l) => l.id === row?.id);
          return (
            <>
              <TextField name="name" label="Leave type" placeholder="Casual" defaultValue={type?.name} error={errors.name} required />
              <TextField name="annualDays" label="Days per year" inputMode="numeric" defaultValue={type?.annualDays ?? 12} error={errors.annualDays} />
            </>
          );
        }}
      />
      {scale && <GradingCard scale={scale} />}
    </div>
  );
}

type Row = { id: string; label: string; meta: string; swatch?: string };

function ListCard({ title, empty, rows, what, save, remove, fields }: {
  title: string;
  empty: string;
  rows: Row[];
  what: string;
  save: (input: never) => Promise<ActionResult>;
  remove: (input: { id: string }) => Promise<ActionResult>;
  fields: (row: Row | null, errors: Record<string, string>) => React.ReactNode;
}) {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const row = editing === "new" ? null : editing;
  return (
    <section className="cp-card flex flex-col p-0">
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <h2 className="title3">{title}</h2>
        <Button size="sm" variant="ghost" icon="plus" onClick={() => setEditing("new")}>Add</Button>
      </div>
      {rows.length === 0 && <p className="body3 border-t border-line px-4 py-6 text-center text-ink-2">{empty}</p>}
      <ul>
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 border-t border-line px-5 py-3.5">
            {r.swatch && <span className="size-3 rounded-full" style={{ background: r.swatch }} />}
            <span className="label1 flex-1">{r.label}</span>
            <span className="body3 text-ink-2">{r.meta}</span>
            <RowMenu label={r.label} onEdit={() => setEditing(r)} remove={{ action: remove, id: r.id, what }} />
          </li>
        ))}
      </ul>
      <FormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={row ? `Edit ${what.toLowerCase()}` : `Add ${what.toLowerCase()}`} submitLabel="Save" success={`${what} saved`} action={save}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={row?.id ?? ""} />
            {fields(row, errors)}
          </>
        )}
      </FormDialog>
    </section>
  );
}

function GradingCard({ scale }: { scale: { id: string; failBelow: number; bands: Band[] } }) {
  const [bands, setBands] = useState(scale.bands);
  const [failBelow, setFailBelow] = useState(scale.failBelow);
  const save = useAction(saveGradingScale, { success: "Grading scale saved" });
  const update = (i: number, patch: Partial<Band>) => setBands(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  return (
    <section className="cp-card flex flex-col p-0 lg:col-span-2">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 pb-4">
        <div className="flex-1">
          <h2 className="title3">Grading scale</h2>
          <p className="body3 text-ink-2">Seeded with NEB letter grading. Edit it here when NEB changes the rules.</p>
        </div>
        <Button size="sm" loading={save.pending} onClick={() => save.run({ id: scale.id, failBelow, bands })}>Save scale</Button>
      </div>
      <div className="cp-table-scroll border-t border-line">
        <table className="cp-table">
          <thead><tr><th>From %</th><th>Letter</th><th>GPA</th><th>Remark</th></tr></thead>
          <tbody>
            {bands.map((b, i) => (
              <tr key={i}>
                {(["min", "letter", "gpa", "remark"] as const).map((key) => (
                  <td key={key}>
                    <input
                      aria-label={`${key} for band ${i + 1}`}
                      value={b[key]}
                      inputMode={key === "min" || key === "gpa" ? "decimal" : undefined}
                      onChange={(e) => update(i, { [key]: key === "min" || key === "gpa" ? Number(e.target.value) || 0 : e.target.value })}
                      className="cp-num h-8 w-full rounded-md bg-transparent px-2 outline-none focus:bg-bg-secondary"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className="body2 flex items-center gap-3 border-t border-line px-5 py-3.5 text-ink-2">
        Not graded (NG) below
        <input value={failBelow} inputMode="numeric" onChange={(e) => setFailBelow(Number(e.target.value) || 0)} className="cp-num h-8 w-16 rounded-md border border-line-2 bg-transparent px-2 text-ink" />
        % in theory or practical
      </label>
    </section>
  );
}
