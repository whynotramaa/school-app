import { useState } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { useCan } from "~/lib/account";
import { useAct, useLoad } from "~/lib/query";
import { Banner, Button, Card, confirm, DateField, Empty, FormSheet, Group, Page, Pill, Row, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"setup.years">>["data"]>;
type Term = Data["terms"][number];

export default function Years() {
  const q = useLoad("setup.years");
  const can = useCan();
  const year = useSheet();
  const term = useSheet<{ yearId: string; term?: Term }>();
  const [busy, setBusy] = useState<string | null>(null);
  const current = useAct("setup.makeYearCurrent", { success: "Current year changed" });
  const remove = useAct("setup.removeTerm", { success: "Term removed" });
  return (
    <Page q={q} title="Years and terms">
      {({ years, terms }) => (
        <>
          {years.length > 0 && !years.some((y) => y.isCurrent) && <Banner tone="warning" title="Choose a current year">Pick which academic year is running now. Attendance, fees and exams use it.</Banner>}
          <Text v="body2" color="textSecondary">Each year runs from 1 Baisakh to the end of Chaitra.</Text>
          {can("setup.saveYear") && <Button label="Add year" variant="secondary" icon="plus" onPress={() => year.show()} block />}
          {years.length === 0 && <Empty module="timetable" title="No academic years yet" body="Add the year your school is running now." />}
          {[...years].reverse().map((y) => {
            const list = terms.filter((t) => t.yearId === y.id);
            return (
              <Card key={y.id}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Text v="title1" num style={{ flex: 1 }}>BS {y.bsYear}</Text>
                  {y.isCurrent && <Pill status="live" label="Current" />}
                </View>
                <Text v="body3" color="textSecondary">{formatBs(y.startsOn)} to {formatBs(y.endsOn)}</Text>
                {list.length > 0 && (
                  <Group>
                    {list.map((t, i) => (
                      <Row key={t.id} title={`${t.position}. ${t.name}`} subtitle={`${formatBs(t.startsOn, "short")} to ${formatBs(t.endsOn, "short")}`} onPress={() => term.show({ yearId: y.id, term: t })} actions={[{ label: "Edit", onPress: () => term.show({ yearId: y.id, term: t }) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${t.name}?`, undefined, "Remove", () => remove.run({ id: t.id })) }]} last={i === list.length - 1} />
                    ))}
                  </Group>
                )}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {!y.isCurrent && can("setup.makeYearCurrent") && <Button label="Make current" size="sm" variant="secondary" loading={current.pending && busy === y.id} disabled={current.pending && busy === y.id} onPress={() => { if (current.pending) return; setBusy(y.id); current.run({ id: y.id }); }} grow />}
                  <Button label="Add term" size="sm" variant="ghost" icon="plus" onPress={() => term.show({ yearId: y.id })} grow />
                </View>
              </Card>
            );
          })}
          {year.open && <YearSheet next={(years.at(-1)?.bsYear ?? 2082) + 1} onClose={year.close} />}
          {term.value && <TermSheet yearId={term.value.yearId} term={term.value.term} position={terms.filter((t) => t.yearId === term.value!.yearId).length + 1} onClose={term.close} />}
        </>
      )}
    </Page>
  );
}

function YearSheet({ next, onClose }: { next: number; onClose: () => void }) {
  const f = useForm({ bsYear: String(next) });
  return (
    <FormSheet open onClose={onClose} title="Add academic year" submitLabel="Add year" success="Year added" action="setup.saveYear" input={() => f.values}>
      {(errors) => <TextField label="BS year" keyboardType="number-pad" {...f.text("bsYear")} error={errors.bsYear} required />}
    </FormSheet>
  );
}

function TermSheet({ yearId, term, position, onClose }: { yearId: string; term?: Term; position: number; onClose: () => void }) {
  const f = useForm({ name: term?.name ?? "", position: String(term?.position ?? position), startsOn: term?.startsOn ?? "", endsOn: term?.endsOn ?? "" });
  return (
    <FormSheet open onClose={onClose} title={term ? "Edit term" : "Add term"} submitLabel="Save term" success="Term saved" action="setup.saveTerm" input={() => ({ id: term?.id ?? "", yearId, ...f.values })}>
      {(errors) => (
        <>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Name" placeholder="First terminal" {...f.text("name")} error={errors.name} required /></View>
            <View style={{ width: 96 }}><TextField label="Order" keyboardType="number-pad" {...f.text("position")} error={errors.position} /></View>
          </View>
          <DateField label="Starts" value={f.values.startsOn} onChange={(v) => f.set("startsOn", v)} error={errors.startsOn} required />
          <DateField label="Ends" value={f.values.endsOn} onChange={(v) => f.set("endsOn", v)} error={errors.endsOn} required />
        </>
      )}
    </FormSheet>
  );
}
