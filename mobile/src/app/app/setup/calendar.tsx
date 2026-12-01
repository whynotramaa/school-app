import { useState } from "react";
import { View } from "react-native";
import { adToBs, BS_MONTHS, daysBetween, formatBs } from "@campus/core/bs";
import { useAct, useLoad } from "~/lib/query";
import { Button, confirm, DateField, Empty, FormSheet, Group, Page, Pill, Row, Section, Select, Text, TextField, ToggleChip, useForm, useSheet } from "~/ui";

type Entry = NonNullable<ReturnType<typeof useLoad<"setup.calendar">>["data"]>["entries"][number];
type Kind = Entry["kind"];
const KIND = { holiday: { label: "Holiday", tone: "success" }, event: { label: "Event", tone: "brand" }, exam: { label: "Exam", tone: "warning" } } as const;
const KINDS = Object.keys(KIND) as Kind[];

export default function CalendarSetup() {
  const q = useLoad("setup.calendar");
  const [filter, setFilter] = useState<Kind | null>(null);
  const edit = useSheet<Entry | "new">();
  const remove = useAct("setup.removeCalendarEntry", { success: "Entry removed" });
  return (
    <Page q={q} title="Calendar">
      {({ entries, canEdit }) => {
        const shown = entries.filter((e) => !filter || e.kind === filter);
        const byMonth = new Map<string, Entry[]>();
        for (const e of shown) {
          const bs = adToBs(e.startsOn);
          const key = `${BS_MONTHS[bs.month - 1]} ${bs.year}`;
          byMonth.set(key, [...(byMonth.get(key) ?? []), e]);
        }
        return (
          <>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <ToggleChip label="All" count={entries.length} on={!filter} onPress={() => setFilter(null)} />
              {KINDS.map((k) => <ToggleChip key={k} label={`${KIND[k].label}s`} count={entries.filter((e) => e.kind === k).length} on={filter === k} onPress={() => setFilter(filter === k ? null : k)} />)}
            </View>
            {canEdit && <Button label="Add to calendar" icon="plus" onPress={() => edit.show("new")} block />}
            {shown.length === 0 && <Empty module="events" title="Nothing on the calendar" body={canEdit ? "Add Dashain and Tihar holidays, exam weeks and school events so attendance and fees skip the right days." : "Holidays, exam weeks and school events show up here once the school adds them."} />}
            {[...byMonth].map(([month, items]) => (
              <Section key={month} title={month}>
                <Group>
                  {items.map((e, i) => {
                    const days = daysBetween(e.startsOn, e.endsOn) + 1;
                    return (
                      <Row
                        key={e.id}
                        leading={<Text v="title1" num style={{ width: 40, textAlign: "center" }}>{adToBs(e.startsOn).day}</Text>}
                        title={e.title}
                        subtitle={`${days > 1 ? `${days} days, until ${formatBs(e.endsOn, "short")}` : "One day"}${e.notes ? ` · ${e.notes}` : ""}`}
                        trailing={<Pill tone={KIND[e.kind].tone} label={KIND[e.kind].label} />}
                        onPress={canEdit ? () => edit.show(e) : undefined}
                        actions={canEdit ? [{ label: "Edit", onPress: () => edit.show(e) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${e.title}?`, undefined, "Remove", () => remove.run({ id: e.id })) }] : undefined}
                        chevron={false}
                        last={i === items.length - 1}
                      />
                    );
                  })}
                </Group>
              </Section>
            ))}
            {edit.value && <EntrySheet entry={edit.value === "new" ? null : edit.value} onClose={edit.close} />}
          </>
        );
      }}
    </Page>
  );
}

function EntrySheet({ entry, onClose }: { entry: Entry | null; onClose: () => void }) {
  const f = useForm({ title: entry?.title ?? "", kind: (entry?.kind ?? "holiday") as Kind, startsOn: entry?.startsOn ?? "", endsOn: entry?.endsOn ?? "", notes: entry?.notes ?? "" });
  return (
    <FormSheet open onClose={onClose} title={entry ? "Edit calendar entry" : "Add to calendar"} submitLabel="Save" success="Calendar updated" action="setup.saveCalendarEntry" input={() => ({ id: entry?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Title" placeholder="Dashain holidays" {...f.text("title")} error={errors.title} required />
          <Select label="Type" value={f.values.kind} options={KINDS.map((k) => ({ value: k, label: KIND[k].label }))} onChange={(v) => f.set("kind", v as Kind)} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><DateField label="From" value={f.values.startsOn} onChange={(v) => f.setValues((x) => ({ ...x, startsOn: v, endsOn: x.endsOn || v }))} error={errors.startsOn} required /></View>
            <View style={{ flex: 1 }}><DateField label="To" value={f.values.endsOn} onChange={(v) => f.set("endsOn", v)} error={errors.endsOn} required /></View>
          </View>
          <TextField label="Notes" {...f.text("notes")} multiline />
        </>
      )}
    </FormSheet>
  );
}
