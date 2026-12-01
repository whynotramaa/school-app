"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, SegmentedControl, Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { todayIso, weekday } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { removeSlot, saveSlot } from "./actions";

type Option = { value: string; label: string };
type Period = { id: string; name: string; startsAt: string; endsAt: string; isBreak: boolean };
type Slot = {
  id: string;
  weekday: number;
  periodId: string;
  sectionId: string;
  subjectId: string;
  staffId: string | null;
  roomId: string | null;
  electiveGroup: string | null;
  subject: string;
  teacher: string | null;
  room: string | null;
  section: string;
  grade: string;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

type Props = {
  canEdit: boolean;
  view: { kind: "section" | "teacher"; id: string };
  periods: Period[];
  slots: Slot[];
  sectionOptions: Option[];
  staffOptions: Option[];
  subjectOptions: Option[];
  roomOptions: Option[];
};

export function TimetableGrid({ canEdit, view, periods, slots, sectionOptions, staffOptions, subjectOptions, roomOptions }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ weekday: number; periodId: string; slot?: Slot } | null>(null);
  const remove = useAction(removeSlot, { success: "Period cleared", onSuccess: () => setEditing(null) });
  const today = weekday(todayIso());

  const cell = (weekday: number, periodId: string) => slots.filter((s) => s.weekday === weekday && s.periodId === periodId);
  const teaching = slots.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="View by"
          value={view.kind}
          onChange={(kind) => router.push(kind === "section" ? `/app/timetable?section=${sectionOptions[0]?.value}` : `/app/timetable?teacher=${staffOptions[0]?.value}`)}
          options={[{ value: "section", label: "Section" }, { value: "teacher", label: "Teacher" }]}
        />
        <Select
          aria-label={view.kind === "section" ? "Section" : "Teacher"}
          value={view.id}
          onChange={(e) => router.push(`/app/timetable?${view.kind}=${e.target.value}`)}
          options={view.kind === "section" ? sectionOptions : staffOptions}
          className="w-56"
        />
        <span className="body3 ml-auto text-ink-2">{teaching} periods a week</span>
      </div>

      <div className="cp-table-wrap">
        <div className="cp-table-scroll">
          <table className="w-full min-w-[880px] table-fixed border-collapse">
            <thead>
              <tr>
                <th className="w-32 bg-bg-secondary px-5 py-3.5 text-left"><span className="label2 text-ink-2">Period</span></th>
                {DAYS.map((d, i) => (
                  <th key={d} className="bg-bg-secondary px-4 py-3.5 text-left">
                    <span className={`label2 ${i === today ? "text-brand-text" : "text-ink-2"}`}>{d}{i === today ? " · today" : ""}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periods.map((p) =>
                p.isBreak ? (
                  <tr key={p.id}>
                    <td colSpan={7} className="border-t border-line bg-bg-secondary px-5 py-2">
                      <span className="label3 tracking-[0.06em] text-ink-3 uppercase">{p.name} · {formatTime(p.startsAt)}</span>
                    </td>
                  </tr>
                ) : (
                  <tr key={p.id}>
                    <td className="border-t border-line px-5 py-3 align-top">
                      <div className="label1">{p.name}</div>
                      <div className="body3 cp-num mt-0.5 text-ink-3">{formatTime(p.startsAt)}</div>
                    </td>
                    {DAYS.map((_, weekday) => {
                      const entries = cell(weekday, p.id);
                      return (
                        <td key={weekday} className="h-[88px] border-t border-l border-line p-1.5 align-top">
                          <div className="flex h-full flex-col gap-1.5">
                            {entries.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => setEditing({ weekday, periodId: p.id, slot: s })}
                                className="press flex flex-1 flex-col rounded-lg bg-acad-tint px-3 py-2 text-left text-[var(--module-academics-text)] disabled:cursor-default"
                              >
                                <span className="label2 truncate">{s.subject}</span>
                                <span className="body3 mt-0.5 truncate opacity-80">
                                  {view.kind === "teacher" ? `${s.grade} ${s.section}` : s.teacher ?? "No teacher"}
                                  {s.room ? ` · ${s.room}` : ""}
                                </span>
                                {s.electiveGroup && <span className="label3 mt-0.5 opacity-70">{s.electiveGroup}</span>}
                              </button>
                            ))}
                            {canEdit && (entries.length === 0 || entries.every((e) => e.electiveGroup)) && (
                              <button
                                type="button"
                                onClick={() => setEditing({ weekday, periodId: p.id })}
                                aria-label={`Add a subject on ${DAYS[weekday]}, ${p.name}`}
                                className={`grid flex-1 place-items-center rounded-lg border border-dashed border-line-2 text-ink-3 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 ${entries.length ? "max-h-7" : ""}`}
                              >
                                +
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing?.slot ? "Edit period" : "Add to timetable"}
        description={editing && `${DAYS[editing.weekday]}, ${periods.find((p) => p.id === editing.periodId)?.name}`}
        submitLabel="Save"
        success="Timetable updated"
        action={saveSlot}
      >
        {(errors) =>
          editing && (
            <>
              <input type="hidden" name="id" value={editing.slot?.id ?? ""} />
              <input type="hidden" name="sectionId" value={view.id} />
              <input type="hidden" name="weekday" value={editing.weekday} />
              <input type="hidden" name="periodId" value={editing.periodId} />
              <Select name="subjectId" label="Subject" defaultValue={editing.slot?.subjectId} options={subjectOptions} error={errors.subjectId} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select name="staffId" label="Teacher" placeholder="Not assigned" defaultValue={editing.slot?.staffId ?? ""} options={staffOptions} />
                <Select name="roomId" label="Room" placeholder="Home room" defaultValue={editing.slot?.roomId ?? ""} options={roomOptions} />
              </div>
              <TextField name="electiveGroup" label="Elective group" placeholder="Group A" defaultValue={editing.slot?.electiveGroup ?? ""} hint="For +2 electives that run at the same time. Leave blank otherwise." />
              {editing.slot && (
                <Button variant="ghost" icon="trash" className="self-start !text-error-text" loading={remove.pending} onClick={() => remove.run({ id: editing.slot!.id })}>
                  Clear this period
                </Button>
              )}
            </>
          )
        }
      </FormDialog>
    </div>
  );
}
