"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, EmptyState, Select, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { Dialog } from "@/components/kit/dialog";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { formatTime } from "@campus/core/time";
import { bookSlot, cancelBooking, createSlots, removeSlot } from "../actions";

type Slot = { id: string; time: string; minutes: number; student: string | null };
type Group = { staffId: string; teacher: string; slots: Slot[] };
type Option = { value: string; label: string };
type Student = { id: string; name: string; sectionId: string };

const endTime = (s: Slot) => {
  const total = Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3)) + s.minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

export function PtmClient({ on, canManage, groups, staffOptions, sections, students }: { on: string; canManage: boolean; groups: Group[]; staffOptions: Option[]; sections: Option[]; students: Student[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<{ slot: Slot; teacher: string } | null>(null);
  useNewShortcut(() => setCreating(true), canManage && staffOptions.length > 0);

  const create = !canManage ? null : <Button icon="plus" onClick={() => setCreating(true)} disabled={staffOptions.length === 0}>Create slots</Button>;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <BsDateField name="on" label="Day" defaultValue={on} required onChange={(iso) => router.push(`/app/messages/ptm?on=${iso}`)} className="w-64" />
        {create}
      </div>

      {groups.length === 0 ? (
        <Card>
          <EmptyState module="events" title="No meeting slots on this day" body={canManage ? "Create a block of slots for a teacher. Then book guardians into them from here." : "Teachers create the slots. Check another day or ask a teacher to add some."} action={create} />
        </Card>
      ) : (
        groups.map((g) => (
          <section key={g.staffId}>
            <h2 className="title3 mb-3">{g.teacher}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {g.slots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setOpen({ slot: s, teacher: g.teacher })}
                  className={`cp-card flex flex-col items-start gap-1 text-left transition-colors hover:bg-hover ${s.student ? "" : "border-dashed"}`}
                >
                  <span className="label1 cp-num">{formatTime(s.time)}</span>
                  <span className={`body3 truncate ${s.student ? "text-ink" : "text-ink-3"}`}>{s.student ?? "Open"}</span>
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      {creating && (
        <FormDialog open onOpenChange={setCreating} title="Create slots" description="Slots are cut from the block, one after another." submitLabel="Create slots" success="Slots created" action={createSlots} onDone={() => router.refresh()}>
          {(errors) => (
            <>
              {staffOptions.length > 1 ? <Select name="staffId" label="Teacher" options={staffOptions} error={errors.staffId} /> : <input type="hidden" name="staffId" value={staffOptions[0].value} />}
              <BsDateField name="on" label="Day" defaultValue={on} required error={errors.on} />
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField name="startTime" type="time" label="From" defaultValue="14:00" required error={errors.startTime} />
                <TextField name="endTime" type="time" label="To" defaultValue="16:00" required error={errors.endTime} />
                <TextField name="minutes" type="number" label="Minutes per slot" defaultValue="10" min={5} max={60} required error={errors.minutes} />
              </div>
            </>
          )}
        </FormDialog>
      )}
      {open && <SlotDialog canManage={canManage} slot={open.slot} teacher={open.teacher} sections={sections} students={students} onClose={() => setOpen(null)} />}
    </div>
  );
}

function SlotDialog({ canManage, slot, teacher, sections, students, onClose }: { canManage: boolean; slot: Slot; teacher: string; sections: Option[]; students: Student[]; onClose: () => void }) {
  const router = useRouter();
  const done = () => {
    onClose();
    router.refresh();
  };
  const [sectionId, setSectionId] = useState(sections.find((s) => students.some((p) => p.sectionId === s.value))?.value ?? "");
  const inSection = students.filter((p) => p.sectionId === sectionId);
  const [studentId, setStudentId] = useState(inSection[0]?.id ?? "");
  const book = useAction(bookSlot, { success: "Slot booked and guardian emailed", onSuccess: done });
  const cancel = useAction(cancelBooking, { success: "Booking cancelled", onSuccess: done });
  const remove = useAction(removeSlot, { success: "Slot removed", onSuccess: done });
  const range = `${formatTime(slot.time)} to ${formatTime(endTime(slot))}`;

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`${teacher}, ${range}`}
      description={slot.student ? `Booked for ${slot.student}.` : `${slot.minutes} minute meeting. Book it for a guardian who called or came in.`}
      footer={
        slot.student ? (
          <>
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button variant="danger" loading={cancel.pending} onClick={() => cancel.run({ slotId: slot.id })}>Cancel booking</Button>
          </>
        ) : (
          <>
            {canManage && <Button variant="ghost" loading={remove.pending} onClick={() => remove.run({ slotId: slot.id })}>Remove slot</Button>}
            <Button loading={book.pending} disabled={!studentId} onClick={() => book.run({ slotId: slot.id, studentId })}>Book slot</Button>
          </>
        )
      }
    >
      {!slot.student && (
        <div className="web flex flex-col gap-5">
          <Select
            label="Section"
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setStudentId(students.find((p) => p.sectionId === e.target.value)?.id ?? "");
            }}
            options={sections}
          />
          <Select label="Student" value={studentId} onChange={(e) => setStudentId(e.target.value)} options={inSection.map((p) => ({ value: p.id, label: p.name }))} />
        </div>
      )}
    </Dialog>
  );
}
