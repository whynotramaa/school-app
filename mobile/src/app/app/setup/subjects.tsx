import { useMemo, useState } from "react";
import { View } from "react-native";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, confirm, Empty, FormSheet, Group, Page, Row, Segmented, Select, SwitchRow, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"setup.subjects">>["data"]>;
type Subject = Data["subjects"][number];

export default function SubjectsSetup() {
  const q = useLoad("setup.subjects");
  const [tab, setTab] = useState<"plan" | "list">("plan");
  const edit = useSheet<Subject | "new">();
  const remove = useAct("setup.removeSubject", { success: "Subject removed" });
  return (
    <Page q={q} title="Subjects">
      {(d) => (
        <>
          <Segmented label="View" value={tab} onChange={setTab} options={[{ value: "plan", label: "By grade" }, { value: "list", label: `All subjects (${d.subjects.length})` }]} />
          <Button label="Add subject" icon="plus" variant="secondary" onPress={() => edit.show("new")} block />
          {d.subjects.length === 0 ? (
            <Empty module="homework" title="No subjects yet" body="Add the subjects you teach, then choose which ones each grade takes." />
          ) : tab === "list" ? (
            <Group>
              {d.subjects.map((s, i) => (
                <Row key={s.id} title={s.name} subtitle={`${s.code ? `${s.code} · ` : ""}${s.theoryFull} theory${s.practicalFull ? ` + ${s.practicalFull} practical` : ""}${s.creditHours ? ` · ${s.creditHours} credit hours` : ""}`} onPress={() => edit.show(s)} actions={[{ label: "Edit", onPress: () => edit.show(s) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${s.name}?`, undefined, "Remove", () => remove.run({ id: s.id })) }]} last={i === d.subjects.length - 1} />
              ))}
            </Group>
          ) : (
            <GradePlan d={d} />
          )}
          {edit.value && <SubjectSheet subject={edit.value === "new" ? null : edit.value} onClose={edit.close} />}
        </>
      )}
    </Page>
  );
}

function GradePlan({ d }: { d: Data }) {
  const [gradeId, setGradeId] = useState(d.grades[0]?.id ?? "");
  const [streamId, setStreamId] = useState(d.streams[0]?.id ?? "");
  const grade = d.grades.find((g) => g.id === gradeId);
  const stream = grade?.plusTwo ? streamId : null;
  const initial = useMemo(() => new Map(d.links.filter((l) => l.gradeId === gradeId && (l.streamId ?? null) === (stream || null)).map((l) => [l.subjectId, l.electiveGroup ?? ""])), [d.links, gradeId, stream]);
  const [draft, setDraft] = useState<Map<string, string> | null>(null);
  const picked = draft ?? initial;
  const save = useAct("setup.setGradeSubjects", { success: "Subjects saved", onSuccess: () => setDraft(null) });
  const toggle = (id: string) => {
    const next = new Map(picked);
    if (next.has(id)) next.delete(id);
    else next.set(id, "");
    setDraft(next);
  };
  return (
    <>
      <Select label="Grade" value={gradeId} options={d.grades.map((g) => ({ value: g.id, label: `${g.name}${d.links.some((l) => l.gradeId === g.id) ? "" : " · none yet"}` }))} onChange={(v) => { setGradeId(v); setDraft(null); }} />
      {grade?.plusTwo && d.streams.length > 0 && <Select label="Stream" value={streamId} options={d.streams.map((s) => ({ value: s.id, label: s.name }))} onChange={(v) => { setStreamId(v); setDraft(null); }} />}
      <Card>
        {d.subjects.map((s) => (
          <View key={s.id} style={{ gap: 8 }}>
            <SwitchRow label={s.name} hint={`${s.theoryFull}${s.practicalFull ? ` + ${s.practicalFull} practical` : ""} marks`} value={picked.has(s.id)} onChange={() => toggle(s.id)} />
            {picked.has(s.id) && grade?.plusTwo && <TextField accessibilityLabel={`Elective group for ${s.name}`} placeholder="Compulsory" value={picked.get(s.id) ?? ""} onChangeText={(v) => setDraft(new Map(picked).set(s.id, v))} />}
          </View>
        ))}
      </Card>
      {grade?.plusTwo && <Text v="body3" color="textSecondary">Leave the group blank for compulsory subjects. Subjects with the same group name are electives a student picks one of.</Text>}
      <Button label="Save subjects" size="lg" loading={save.pending} disabled={!draft} onPress={() => save.run({ gradeId, streamId: stream, entries: [...picked].map(([subjectId, electiveGroup]) => ({ subjectId, electiveGroup })) })} block />
    </>
  );
}

function SubjectSheet({ subject, onClose }: { subject: Subject | null; onClose: () => void }) {
  const f = useForm({ name: subject?.name ?? "", code: subject?.code ?? "", theoryFull: String(subject?.theoryFull ?? 75), practicalFull: String(subject?.practicalFull ?? 25), creditHours: subject?.creditHours == null ? "" : String(subject.creditHours) });
  return (
    <FormSheet open onClose={onClose} title={subject ? "Edit subject" : "Add subject"} submitLabel="Save subject" success="Subject saved" action="setup.saveSubject" input={() => ({ id: subject?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Name" placeholder="Compulsory Mathematics" {...f.text("name")} error={errors.name} required />
          <TextField label="Code" placeholder="MTH" autoCapitalize="characters" {...f.text("code")} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Theory" keyboardType="number-pad" {...f.text("theoryFull")} error={errors.theoryFull} /></View>
            <View style={{ flex: 1 }}><TextField label="Practical" keyboardType="number-pad" {...f.text("practicalFull")} error={errors.practicalFull} /></View>
          </View>
          <TextField label="Credit hours" keyboardType="decimal-pad" {...f.text("creditHours")} error={errors.creditHours} />
        </>
      )}
    </FormSheet>
  );
}
