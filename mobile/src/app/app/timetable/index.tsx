import { useState } from "react";
import { todayIso, weekday } from "@campus/core/bs";
import { DayPeriods, DAYS, DayStrip, useDay } from "~/features/timetable/day";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Button, Empty, FormSheet, IconButton, Page, Segmented, Select, Text, TextField, useForm } from "~/ui";

type Data = NonNullable<NonNullable<ReturnType<typeof useLoad<"timetable.week">>["data"]>>;
type Slot = Data["slots"][number];
type Editing = { weekday: number; periodId: string; period: string; slot?: Slot };

export default function Timetable() {
  const [p, set] = useParams("section", "teacher");
  const q = useLoad("timetable.week", p);
  const today = weekday(todayIso());
  const [day, setDay] = useDay(today);
  const [editing, setEditing] = useState<Editing | null>(null);
  return (
    <Page q={q} title="Timetable" headerRight={() => <IconButton icon="refresh" label="Substitutions" onPress={() => go("/app/timetable/substitutions")} />}>
      {(d) =>
        !d ? (
          <Empty module="timetable" title="Timetable isn't ready" body="Add sections and a bell schedule in setup first." />
        ) : (
          <>
            <Segmented label="View by" value={d.view.kind} onChange={(k) => set(k === "section" ? { section: d.sectionOptions[0]?.value, teacher: undefined } : { teacher: d.staffOptions[0]?.value, section: undefined })} options={[{ value: "section", label: "Section" }, { value: "teacher", label: "Teacher" }]} />
            <Select label={d.view.kind === "section" ? "Section" : "Teacher"} value={d.view.id} options={d.view.kind === "section" ? d.sectionOptions : d.staffOptions} onChange={(v) => set(d.view.kind === "section" ? { section: v } : { teacher: v })} searchable />
            <Text v="body3" color="textSecondary">{d.slots.length} periods a week</Text>
            <DayStrip day={day} today={today} onChange={setDay} />
            <DayPeriods
              today={weekday(todayIso())}
              periods={d.periods}
              slots={d.slots}
              day={day}
              by={d.view.kind}
              onSlot={d.canEdit ? (slot, per) => setEditing({ weekday: day, periodId: per.id, period: per.name, slot }) : undefined}
              onEmpty={d.canEdit ? (per) => setEditing({ weekday: day, periodId: per.id, period: per.name }) : undefined}
            />
            {editing && <SlotSheet key={`${editing.weekday}${editing.periodId}${editing.slot?.id}`} d={d} editing={editing} onClose={() => setEditing(null)} />}
          </>
        )
      }
    </Page>
  );
}

function SlotSheet({ d, editing, onClose }: { d: Data; editing: Editing; onClose: () => void }) {
  const s = editing.slot;
  const f = useForm({ subjectId: s?.subjectId ?? "", staffId: s?.staffId ?? "", roomId: s?.roomId ?? "", electiveGroup: s?.electiveGroup ?? "" });
  const remove = useAct("timetable.removeSlot", { success: "Period cleared", onSuccess: onClose });
  return (
    <FormSheet open onClose={onClose} title={s ? "Edit period" : "Add to timetable"} description={`${DAYS[editing.weekday]}, ${editing.period}`} submitLabel="Save" success="Timetable updated" action="timetable.saveSlot" input={() => ({ id: s?.id ?? "", sectionId: d.view.id, weekday: editing.weekday, periodId: editing.periodId, ...f.values })}>
      {(errors) => (
        <>
          <Select label="Subject" value={f.values.subjectId} options={d.subjectOptions} onChange={(v) => f.set("subjectId", v)} error={errors.subjectId} searchable />
          <Select label="Teacher" placeholder="Not assigned" value={f.values.staffId} options={d.staffOptions} onChange={(v) => f.set("staffId", v)} searchable />
          <Select label="Room" placeholder="Home room" value={f.values.roomId} options={d.roomOptions} onChange={(v) => f.set("roomId", v)} />
          <TextField label="Elective group" placeholder="Group A" {...f.text("electiveGroup")} hint="For +2 electives that run at the same time. Leave blank otherwise." />
          {s && <Button label="Clear this period" variant="ghost" icon="trash" loading={remove.pending} onPress={() => remove.run({ id: s.id })} />}
        </>
      )}
    </FormSheet>
  );
}

