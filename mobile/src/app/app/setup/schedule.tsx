import { useState } from "react";
import { View } from "react-native";
import { formatTime } from "@campus/core/time";
import { useAct, useLoad } from "~/lib/query";
import { Button, confirm, Empty, FormSheet, Group, Page, Row, SwitchRow, TextField, TimeField, useForm, useSheet } from "~/ui";

type Period = NonNullable<ReturnType<typeof useLoad<"setup.schedule">>["data"]>["periods"][number];

export default function Schedule() {
  const q = useLoad("setup.schedule");
  const edit = useSheet<Period | "new">();
  const remove = useAct("setup.removePeriod", { success: "Period removed" });
  return (
    <Page q={q} title="Bell schedule">
      {({ periods }) => (
        <>
          <Button label="Add period" icon="plus" onPress={() => edit.show("new")} block />
          {periods.length === 0 ? (
            <Empty module="timetable" title="No periods yet" body="Add your bell schedule so timetables have slots to fill." />
          ) : (
            <Group>
              {periods.map((p, i) => (
                <Row key={p.id} title={p.name} subtitle={`${formatTime(p.startsAt)} to ${formatTime(p.endsAt)}${p.isBreak ? " · Break" : ""}`} icon={p.isBreak ? "leaf" : "clock"} onPress={() => edit.show(p)} actions={[{ label: "Edit", onPress: () => edit.show(p) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${p.name}?`, undefined, "Remove", () => remove.run({ id: p.id })) }]} last={i === periods.length - 1} />
              ))}
            </Group>
          )}
          {edit.value && <PeriodSheet period={edit.value === "new" ? null : edit.value} last={periods.at(-1)} count={periods.length} onClose={edit.close} />}
        </>
      )}
    </Page>
  );
}

function PeriodSheet({ period, last, count, onClose }: { period: Period | null; last?: Period; count: number; onClose: () => void }) {
  const f = useForm({ name: period?.name ?? "", startsAt: period?.startsAt.slice(0, 5) ?? last?.endsAt.slice(0, 5) ?? "", endsAt: period?.endsAt.slice(0, 5) ?? "" });
  const [isBreak, setBreak] = useState(period?.isBreak ?? false);
  return (
    <FormSheet open onClose={onClose} title={period ? "Edit period" : "Add period"} submitLabel="Save period" success="Bell schedule updated" action="setup.savePeriod" input={() => ({ id: period?.id ?? "", ...f.values, isBreak, position: period?.position ?? count })}>
      {(errors) => (
        <>
          <TextField label="Name" placeholder="Period 8" {...f.text("name")} error={errors.name} required />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TimeField label="Starts" value={f.values.startsAt} onChange={(v) => f.set("startsAt", v)} error={errors.startsAt} /></View>
            <View style={{ flex: 1 }}><TimeField label="Ends" value={f.values.endsAt} onChange={(v) => f.set("endsAt", v)} error={errors.endsAt} /></View>
          </View>
          <SwitchRow label="This is a break" hint="Breaks show on the timetable but take no attendance." value={isBreak} onChange={setBreak} />
        </>
      )}
    </FormSheet>
  );
}
