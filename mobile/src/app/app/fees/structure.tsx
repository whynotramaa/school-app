import { useState } from "react";
import { View } from "react-native";
import { MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, confirm, Empty, FormSheet, Group, Page, Pill, Row, Section, SeeAll, Select, SwitchRow, Text, TextField, ToggleChip, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"fees.structure">>["data"]>;
type Head = Data["structure"]["heads"][number];
type Cadence = Head["cadence"];

const CADENCE = [
  { value: "monthly", label: "Every month" },
  { value: "term", label: "Each term" },
  { value: "annual", label: "Once a year" },
  { value: "one_time", label: "One time" },
];
const CADENCE_LABEL = Object.fromEntries(CADENCE.map((c) => [c.value, c.label]));
const keyOf = (gradeId: string, streamId: string | null, headId: string) => `${gradeId}:${streamId ?? ""}:${headId}`;

export default function Structure() {
  const q = useLoad("fees.structure");
  return (
    <Page q={q} title="Fee structure">
      {(d) => (
        <>
          <Heads heads={d.structure.heads} />
          {d.structure.heads.length > 0 && <Amounts key={JSON.stringify(d.structure.cells)} s={d.structure} />}
          <Concessions c={d.concessions} />
        </>
      )}
    </Page>
  );
}

function Heads({ heads }: { heads: Head[] }) {
  const edit = useSheet<Head | "new">();
  const remove = useAct("fees.removeHead", { success: "Head removed" });
  return (
    <Section title="Fee heads" description="Monthly heads bill every month, the rest bill in the months you choose." action={<SeeAll label="Add" icon="plus" onPress={() => edit.show("new")} />}>
      {heads.length === 0 ? (
        <Empty card module="fees" title="No fee heads yet" body="Start with monthly tuition, then add admission, exam, lab or ECA fees." action={<Button label="Add head" onPress={() => edit.show("new")} />} />
      ) : (
        <Group>
          {heads.map((h, i) => (
            <Row key={h.id} title={h.name} subtitle={CADENCE_LABEL[h.cadence]} icon="wallet" onPress={() => edit.show(h)} actions={[{ label: "Edit", onPress: () => edit.show(h) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${h.name}?`, undefined, "Remove", () => remove.run({ id: h.id })) }]} last={i === heads.length - 1} />
          ))}
        </Group>
      )}
      {edit.value && <HeadSheet head={edit.value === "new" ? null : edit.value} onClose={edit.close} />}
    </Section>
  );
}

function HeadSheet({ head, onClose }: { head: Head | null; onClose: () => void }) {
  const f = useForm({ name: head?.name ?? "", cadence: (head?.cadence ?? "monthly") as Cadence });
  return (
    <FormSheet open onClose={onClose} title={head ? `Edit ${head.name}` : "Add fee head"} submitLabel="Save head" success="Fee head saved" action="fees.saveHead" input={() => ({ id: head?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Name" placeholder="Monthly tuition" {...f.text("name")} error={errors.name} required />
          <Select label="Billed" value={f.values.cadence} options={CADENCE} onChange={(v) => f.set("cadence", v as Cadence)} />
        </>
      )}
    </FormSheet>
  );
}

function Amounts({ s }: { s: Data["structure"] }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(s.cells.map((c) => [keyOf(c.gradeId, c.streamId, c.headId), String(c.amount / 100)])));
  const [months, setMonths] = useState<Record<string, number[]>>(() => Object.fromEntries(s.cells.filter((c) => c.months.length).map((c) => [c.headId, c.months])));
  const save = useAct("fees.saveStructure", { success: "Fee structure saved" });
  const rows = s.grades.flatMap((g) => [
    { gradeId: g.id, streamId: null as string | null, label: g.name },
    ...(g.plusTwo ? s.streams.map((x) => ({ gradeId: g.id, streamId: x.id as string | null, label: `${g.name}, ${x.name}` })) : []),
  ]);
  const periodic = s.heads.filter((h) => h.cadence !== "monthly");
  const toggle = (headId: string, m: number) => setMonths((prev) => {
    const cur = prev[headId] ?? [];
    return { ...prev, [headId]: cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b) };
  });
  const submit = () => save.run({
    cells: rows.flatMap((r) => s.heads.map((h) => ({ gradeId: r.gradeId, streamId: r.streamId, headId: h.id, amount: Math.round(Number(values[keyOf(r.gradeId, r.streamId, h.id)] || 0) * 100) }))).filter((c) => c.amount > 0),
    months,
  });
  return (
    <Section title="Amounts by grade" description="Rupees per billing period for the current year. Stream rows override the grade row. Leave blank to skip.">
      {rows.map((r) => (
        <Card key={`${r.gradeId}${r.streamId}`}>
          <Text v="title3">{r.label}</Text>
          {s.heads.map((h) => {
            const k = keyOf(r.gradeId, r.streamId, h.id);
            return <TextField key={h.id} label={h.name} accessibilityLabel={`${r.label} ${h.name}`} keyboardType="decimal-pad" placeholder="0" value={values[k] ?? ""} onChangeText={(v) => setValues((prev) => ({ ...prev, [k]: v }))} />;
          })}
        </Card>
      ))}
      {periodic.map((h) => (
        <View key={h.id} style={{ gap: 12 }}>
          <Text v="label1">{h.name} is billed in</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {MONTH_OPTIONS.map((m) => <ToggleChip key={m.value} label={m.label} on={(months[h.id] ?? []).includes(Number(m.value))} onPress={() => toggle(h.id, Number(m.value))} />)}
          </View>
        </View>
      ))}
      <Button label="Save amounts" size="lg" loading={save.pending} onPress={submit} block />
    </Section>
  );
}

function Concessions({ c }: { c: Data["concessions"] }) {
  const add = useSheet();
  const remove = useAct("fees.removeConcession", { success: "Concession removed" });
  const headName = (id: string | null) => c.heads.find((h) => h.value === id)?.label ?? "All heads";
  return (
    <Section title="Concessions" description="Discounts and scholarships per student. They apply to invoices generated from now on." action={<SeeAll label="Add" icon="plus" onPress={() => add.show()} />}>
      {c.rows.length === 0 ? (
        <Empty card module="fees" title="No concessions this year" body="Add a percentage or fixed discount for a student, with the reason on record." />
      ) : (
        <Group>
          {c.rows.map((r, i) => (
            <Row key={r.id} title={r.student} subtitle={`${headName(r.headId)} · ${r.reason}`} value={r.kind === "percent" ? `${r.value}%` : formatPaisa(r.value)} trailing={r.isScholarship ? <Pill tone="brand" label="Scholarship" /> : undefined} actions={[{ label: "Remove", destructive: true, onPress: () => confirm(`Remove concession for ${r.student}?`, undefined, "Remove", () => remove.run({ id: r.id })) }]} chevron={false} last={i === c.rows.length - 1} />
          ))}
        </Group>
      )}
      {add.open && <ConcessionSheet c={c} onClose={add.close} />}
    </Section>
  );
}

function ConcessionSheet({ c, onClose }: { c: Data["concessions"]; onClose: () => void }) {
  const f = useForm({ studentId: "", headId: "", kind: "percent" as "percent" | "amount", value: "", reason: "" });
  const [scholarship, setScholarship] = useState(false);
  return (
    <FormSheet open onClose={onClose} title="Add concession" description="Applies to invoices generated from now on." submitLabel="Add concession" success="Concession added" action="fees.addConcession" input={() => ({ ...f.values, isScholarship: scholarship })}>
      {(errors) => (
        <>
          <Select label="Student" placeholder="Choose a student" value={f.values.studentId} options={c.students} onChange={(v) => f.set("studentId", v)} error={errors.studentId} searchable />
          <Select label="Applies to" value={f.values.headId} options={[{ value: "", label: "All heads" }, ...c.heads]} onChange={(v) => f.set("headId", v)} />
          <Select label="Type" value={f.values.kind} options={[{ value: "percent", label: "Percent" }, { value: "amount", label: "Amount per invoice" }]} onChange={(v) => f.set("kind", v as "percent")} />
          <TextField label={f.values.kind === "percent" ? "Percent off" : "Rupees off"} keyboardType="decimal-pad" {...f.text("value")} error={errors.value} required />
          <TextField label="Reason" placeholder="Second child, staff child, merit scholarship" {...f.text("reason")} multiline error={errors.reason} required />
          <SwitchRow label="Counts toward the scholarship quota" value={scholarship} onChange={setScholarship} />
        </>
      )}
    </FormSheet>
  );
}
