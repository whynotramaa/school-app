import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { ColorField } from "~/features/setup/color-field";
import { useCan } from "~/lib/account";
import { useAct, useLoad } from "~/lib/query";
import type { Proc } from "~/lib/rpc";
import { Button, Card, confirm, FormSheet, Group, Page, Row, Section, SeeAll, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"setup.more">>["data"]>;
type Item = { id: string; label: string; meta: string; swatch?: string };

export default function More() {
  const q = useLoad("setup.more");
  return (
    <Page q={q} title="Rooms, houses and rules">
      {(d) => (
        <>
          <ListCard title="Rooms" empty="Add classrooms and labs to use them in timetables." what="Room" remove="setup.removeRoom" items={d.rooms.map((r) => ({ id: r.id, label: r.name, meta: r.capacity ? `${r.capacity} seats` : "" }))} sheet={(id, close) => <RoomSheet room={d.rooms.find((r) => r.id === id)} onClose={close} />} />
          <ListCard title="Houses" empty="Add houses for sports and house points." what="House" remove="setup.removeHouse" items={d.houses.map((h) => ({ id: h.id, label: h.name, meta: "", swatch: h.color }))} sheet={(id, close) => <HouseSheet house={d.houses.find((h) => h.id === id)} onClose={close} />} />
          <ListCard title="Staff leave types" empty="Add the leave your staff can take each year." what="Leave type" remove="setup.removeLeaveType" items={d.leaveTypes.map((l) => ({ id: l.id, label: l.name, meta: `${l.annualDays} days a year` }))} sheet={(id, close) => <LeaveTypeSheet type={d.leaveTypes.find((l) => l.id === id)} onClose={close} />} />
          {d.scale && <Grading scale={d.scale} />}
        </>
      )}
    </Page>
  );
}

function ListCard({ title, empty, what, items, remove, sheet }: { title: string; empty: string; what: string; items: Item[]; remove: Extract<Proc, `setup.remove${string}`>; sheet: (id: string | undefined, close: () => void) => ReactNode }) {
  const edit = useSheet<Item | "new">();
  const del = useAct(remove, { success: `${what} removed` });
  const editable = useCan()(remove);
  return (
    <Section title={title} action={editable ? <SeeAll label="Add" icon="plus" onPress={() => edit.show("new")} /> : undefined}>
      <Group>
        {items.length === 0 && <Row title={empty} icon="info" last />}
        {items.map((r, i) => (
          <Row
            key={r.id}
            title={r.label}
            subtitle={r.meta || null}
            leading={r.swatch ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: r.swatch }} /> : undefined}
            onPress={editable ? () => edit.show(r) : undefined}
            actions={editable ? [{ label: "Edit", onPress: () => edit.show(r) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${r.label}?`, undefined, "Remove", () => del.run({ id: r.id })) }] : undefined}
            chevron={false}
            last={i === items.length - 1}
          />
        ))}
      </Group>
      {edit.value && sheet(edit.value === "new" ? undefined : edit.value.id, edit.close)}
    </Section>
  );
}

function RoomSheet({ room, onClose }: { room?: Data["rooms"][number]; onClose: () => void }) {
  const f = useForm({ name: room?.name ?? "", capacity: room?.capacity ? String(room.capacity) : "" });
  return (
    <FormSheet open onClose={onClose} title={room ? "Edit room" : "Add room"} submitLabel="Save" success="Room saved" action="setup.saveRoom" input={() => ({ id: room?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Room" placeholder="Physics lab" {...f.text("name")} error={errors.name} required />
          <TextField label="Seats" keyboardType="number-pad" {...f.text("capacity")} error={errors.capacity} />
        </>
      )}
    </FormSheet>
  );
}

function HouseSheet({ house, onClose }: { house?: Data["houses"][number]; onClose: () => void }) {
  const f = useForm({ name: house?.name ?? "", color: house?.color ?? "#0b70d5" });
  return (
    <FormSheet open onClose={onClose} title={house ? "Edit house" : "Add house"} submitLabel="Save" success="House saved" action="setup.saveHouse" input={() => ({ id: house?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="House" placeholder="Everest" {...f.text("name")} error={errors.name} required />
          <ColorField label="Colour" value={f.values.color} onChange={(v) => f.set("color", v)} error={errors.color} />
        </>
      )}
    </FormSheet>
  );
}

function LeaveTypeSheet({ type, onClose }: { type?: Data["leaveTypes"][number]; onClose: () => void }) {
  const f = useForm({ name: type?.name ?? "", annualDays: String(type?.annualDays ?? 12) });
  return (
    <FormSheet open onClose={onClose} title={type ? "Edit leave type" : "Add leave type"} submitLabel="Save" success="Leave type saved" action="setup.saveLeaveType" input={() => ({ id: type?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Leave type" placeholder="Casual" {...f.text("name")} error={errors.name} required />
          <TextField label="Days per year" keyboardType="number-pad" {...f.text("annualDays")} error={errors.annualDays} />
        </>
      )}
    </FormSheet>
  );
}

function Grading({ scale }: { scale: NonNullable<Data["scale"]> }) {
  const [bands, setBands] = useState(() => scale.bands.map((b) => ({ min: String(b.min), letter: b.letter, gpa: String(b.gpa), remark: b.remark })));
  const [failBelow, setFailBelow] = useState(String(scale.failBelow));
  const save = useAct("setup.saveGradingScale", { success: "Grading scale saved" });
  const update = (i: number, patch: Partial<(typeof bands)[number]>) => setBands(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  return (
    <Section title="Grading scale" description="Seeded with NEB letter grading. Edit it here when NEB changes the rules.">
      {bands.map((b, i) => (
        <Card key={i}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="From %" keyboardType="decimal-pad" value={b.min} onChangeText={(v) => update(i, { min: v })} accessibilityLabel={`From percent for band ${i + 1}`} /></View>
            <View style={{ flex: 1 }}><TextField label="Letter" value={b.letter} onChangeText={(v) => update(i, { letter: v })} autoCapitalize="characters" accessibilityLabel={`Letter for band ${i + 1}`} /></View>
            <View style={{ flex: 1 }}><TextField label="GPA" keyboardType="decimal-pad" value={b.gpa} onChangeText={(v) => update(i, { gpa: v })} accessibilityLabel={`GPA for band ${i + 1}`} /></View>
          </View>
          <TextField label="Remark" value={b.remark} onChangeText={(v) => update(i, { remark: v })} accessibilityLabel={`Remark for band ${i + 1}`} />
        </Card>
      ))}
      <Card>
        <TextField label="Not graded (NG) below this % in theory or practical" keyboardType="number-pad" value={failBelow} onChangeText={setFailBelow} />
        {save.errors.bands ? <Text v="body3" color="errorText">{save.errors.bands}</Text> : null}
        <Button label="Save scale" loading={save.pending} onPress={() => save.run({ id: scale.id, failBelow, bands })} block />
      </Card>
    </Section>
  );
}
