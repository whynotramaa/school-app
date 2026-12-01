"use client";

import { useState } from "react";
import { Button, Checkbox, EmptyState, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { formatTime, minutesBetween } from "@campus/core/time";
import { removePeriod, savePeriod } from "../actions";

type Period = { id: string; name: string; startsAt: string; endsAt: string; isBreak: boolean; position: number };

export function ScheduleClient({ periods }: { periods: Period[] }) {
  const [editing, setEditing] = useState<Period | "new" | null>(null);
  const period = editing === "new" ? null : editing;
  const last = periods.at(-1);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="title2">Daily periods</h2>
          <p className="body2 text-ink-2">The same bell schedule runs Sunday to Friday.</p>
        </div>
        <Button icon="plus" variant="secondary" onClick={() => setEditing("new")}>Add period</Button>
      </div>
      {periods.length === 0 ? (
        <div className="cp-card"><EmptyState module="timetable" title="No periods yet" body="Add your bell schedule so timetables have slots to fill." action={<Button icon="plus" onClick={() => setEditing("new")}>Add period</Button>} /></div>
      ) : (
        <ol className="cp-card p-0">
          {periods.map((p) => (
            <li key={p.id} className={`flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0 ${p.isBreak ? "bg-bg-secondary" : ""}`}>
              <span className="body2 cp-num w-36 text-ink-2">{formatTime(p.startsAt)} – {formatTime(p.endsAt)}</span>
              <span className={`label1 flex-1 ${p.isBreak ? "text-ink-2" : ""}`}>{p.name}</span>
              <span className="body3 cp-num text-ink-3">{minutesBetween(p.startsAt, p.endsAt)} min</span>
              <RowMenu label={p.name} onEdit={() => setEditing(p)} remove={{ action: removePeriod, id: p.id, what: "Period" }} />
            </li>
          ))}
        </ol>
      )}
      <FormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={period ? "Edit period" : "Add period"} submitLabel="Save period" success="Bell schedule updated" action={savePeriod}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={period?.id ?? ""} />
            <input type="hidden" name="position" value={period?.position ?? periods.length} />
            <TextField name="name" label="Name" placeholder="Period 8" defaultValue={period?.name} error={errors.name} required />
            <div className="grid grid-cols-2 gap-4">
              <TextField name="startsAt" type="time" label="Starts" defaultValue={period?.startsAt.slice(0, 5) ?? last?.endsAt.slice(0, 5)} error={errors.startsAt} required />
              <TextField name="endsAt" type="time" label="Ends" defaultValue={period?.endsAt.slice(0, 5)} error={errors.endsAt} required />
            </div>
            <Checkbox name="isBreak" label="This is a break" description="Breaks show on the timetable but take no attendance." defaultChecked={period?.isBreak} />
          </>
        )}
      </FormDialog>
    </div>
  );
}
