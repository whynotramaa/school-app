import { useState } from "react";
import { View } from "react-native";
import { formatTime } from "@campus/core/time";
import { StudentPick } from "~/features/messages/student-pick";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, DateField, Empty, FormSheet, IconButton, Page, Press, Section, Select, Sheet, Text, TextField, TimeField, themed, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"messages.ptm">>["data"]>;
type Slot = Data["groups"][number]["slots"][number];

export default function Ptm() {
  const [p, set] = useParams("on");
  const q = useLoad("messages.ptm", p);
  const create = useSheet();
  const [open, setOpen] = useState<{ slot: Slot; teacher: string } | null>(null);
  const s = useStyles();
  return (
    <Page q={q} title="Parent meetings" headerRight={q.data?.canManage && q.data.staffOptions.length ? () => <IconButton icon="plus" label="Create slots" onPress={() => create.show()} /> : undefined}>
      {(d) => (
        <>
          <Card><DateField label="Day" value={d.on} onChange={(v) => set({ on: v })} /></Card>
          {d.groups.length === 0 ? (
            <Empty module="events" title="No meeting slots on this day" body={d.canManage ? "Create a block of slots for a teacher. Then book guardians into them here." : "Teachers create the slots. Check another day."} action={d.canManage && d.staffOptions.length ? <Button label="Create slots" icon="plus" onPress={() => create.show()} /> : undefined} />
          ) : (
            d.groups.map((g) => (
              <Section key={g.staffId} title={g.teacher} description={`${g.slots.filter((x) => x.student).length} of ${g.slots.length} booked`}>
                <View style={s.grid}>
                  {g.slots.map((sl) => (
                    <Press key={sl.id} onPress={() => setOpen({ slot: sl, teacher: g.teacher })} style={[s.slot, !sl.student && s.open]} accessibilityLabel={`${formatTime(sl.time)}, ${sl.student ?? "open"}`}>
                      <Text v="label1" num>{formatTime(sl.time)}</Text>
                      <Text v="body3" color={sl.student ? "textPrimary" : "textTertiary"} numberOfLines={1}>{sl.student ?? "Open"}</Text>
                    </Press>
                  ))}
                </View>
              </Section>
            ))
          )}
          <CreateSlots open={create.open} onClose={create.close} d={d} />
          {open && <SlotSheet key={open.slot.id} {...open} d={d} onClose={() => setOpen(null)} />}
        </>
      )}
    </Page>
  );
}

function CreateSlots({ open, onClose, d }: { open: boolean; onClose: () => void; d: Data }) {
  const f = useForm({ staffId: d.staffOptions[0]?.value ?? "", on: d.on, startTime: "14:00", endTime: "16:00", minutes: "10" });
  return (
    <FormSheet open={open} onClose={onClose} title="Create slots" description="Splits the time into equal meeting slots." submitLabel="Create" success={(r) => `${r.made} slots created${r.skipped ? `, ${r.skipped} skipped` : ""}`} action="messages.createSlots" input={() => ({ ...f.values, minutes: Number(f.values.minutes) })}>
      {(errors) => (
        <>
          {d.staffOptions.length > 1 && <Select label="Teacher" value={f.values.staffId} options={d.staffOptions} onChange={(v) => f.set("staffId", v)} error={errors.staffId} searchable />}
          <DateField label="Day" value={f.values.on} onChange={(v) => f.set("on", v)} error={errors.on} required />
          <TimeField label="From" value={f.values.startTime} onChange={(v) => f.set("startTime", v)} error={errors.startTime} />
          <TimeField label="To" value={f.values.endTime} onChange={(v) => f.set("endTime", v)} error={errors.endTime} />
          <TextField label="Minutes per slot" keyboardType="number-pad" {...f.text("minutes")} error={errors.minutes} required />
        </>
      )}
    </FormSheet>
  );
}

function SlotSheet({ slot, teacher, d, onClose }: { slot: Slot; teacher: string; d: Data; onClose: () => void }) {
  const first = d.students[0];
  const [pick, setPick] = useState({ sectionId: first?.sectionId ?? "", studentId: first?.id ?? "" });
  const book = useAct("messages.bookSlot", { success: "Slot booked and guardian emailed", onSuccess: onClose });
  const cancel = useAct("messages.cancelBooking", { success: "Booking cancelled", onSuccess: onClose });
  const remove = useAct("messages.removeSlot", { success: "Slot removed", onSuccess: onClose });
  return (
    <Sheet
      open
      onClose={onClose}
      title={`${formatTime(slot.time)} with ${teacher}`}
      description={`${slot.minutes} minutes`}
      footer={
        slot.student ? (
          <Button label="Cancel booking" variant="danger" loading={cancel.pending} onPress={() => cancel.run({ slotId: slot.id })} grow />
        ) : (
          <>
            {d.canManage && <Button label="Remove" variant="secondary" loading={remove.pending} onPress={() => remove.run({ slotId: slot.id })} />}
            <Button label="Book slot" loading={book.pending} disabled={!pick.studentId} onPress={() => book.run({ slotId: slot.id, studentId: pick.studentId })} grow />
          </>
        )
      }
    >
      {slot.student ? <Text v="body1">Booked for {slot.student}'s guardians.</Text> : <StudentPick sections={d.sections} students={d.students} sectionId={pick.sectionId} studentId={pick.studentId} onChange={setPick} />}
    </Sheet>
  );
}

const useStyles = themed((c) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  slot: { width: "31%", flexGrow: 1, gap: 4, padding: 12, borderRadius: 14, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle },
  open: { borderStyle: "dashed", borderColor: c.borderModerate, backgroundColor: "transparent" },
}));
