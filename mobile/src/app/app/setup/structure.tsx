import { View } from "react-native";
import { useAct, useLoad } from "~/lib/query";
import { Avatar, Button, Card, confirm, FormSheet, Group, Page, Row, Section, SeeAll, Select, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"setup.structure">>["data"]>;
type Grade = Data["grades"][number];
type SectionRow = Data["sections"][number];
type Stream = Data["streams"][number];

export default function StructureSetup() {
  const q = useLoad("setup.structure");
  const grade = useSheet<{ levelId: string; grade?: Grade }>();
  const section = useSheet<{ gradeId: string; section?: SectionRow }>();
  const stream = useSheet<Stream | "new">();
  const removeGrade = useAct("setup.removeGrade", { success: "Grade removed" });
  const removeSection = useAct("setup.removeSection", { success: "Section removed" });
  const removeStream = useAct("setup.removeStream", { success: "Stream removed" });
  return (
    <Page q={q} title="Grades and sections">
      {(d) => (
        <>
          {d.levels.map((level) => (
            <Section key={level.id} title={level.name} action={<SeeAll label="Add grade" icon="plus" onPress={() => grade.show({ levelId: level.id })} />}>
              {d.grades.filter((g) => g.levelId === level.id).map((g) => {
                const list = d.sections.filter((s) => s.gradeId === g.id);
                return (
                  <Card key={g.id}>
                    <Row title={g.name} subtitle={`${list.length} ${list.length === 1 ? "section" : "sections"}`} onPress={() => grade.show({ levelId: level.id, grade: g })} actions={[{ label: "Edit", onPress: () => grade.show({ levelId: level.id, grade: g }) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${g.name}?`, "Only grades with no sections or students can be removed.", "Remove", () => removeGrade.run({ id: g.id })) }]} chevron={false} last />
                    {list.length > 0 && (
                      <Group>
                        {list.map((s, i) => {
                          const teacher = s.classTeacherId ? d.staffNames[s.classTeacherId] : null;
                          return (
                            <Row
                              key={s.id}
                              leading={<View style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" }}><Text v="title3">{s.name}</Text></View>}
                              title={teacher ?? "No class teacher"}
                              trailing={teacher ? <Avatar name={teacher} size={28} /> : undefined}
                              onPress={() => section.show({ gradeId: g.id, section: s })}
                              actions={[{ label: "Edit", onPress: () => section.show({ gradeId: g.id, section: s }) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${g.name} ${s.name}?`, undefined, "Remove", () => removeSection.run({ id: s.id })) }]}
                              chevron={false}
                              accessibilityLabel={`Section ${s.name}, ${teacher ?? "no class teacher"}`}
                              last={i === list.length - 1}
                            />
                          );
                        })}
                      </Group>
                    )}
                    <Button label="Add section" size="sm" variant="ghost" icon="plus" onPress={() => section.show({ gradeId: g.id })} />
                  </Card>
                );
              })}
            </Section>
          ))}
          <Section title="+2 streams" description="Streams decide which subjects a Grade 11 or 12 student takes." action={<SeeAll label="Add" icon="plus" onPress={() => stream.show("new")} />}>
            <Group>
              {d.streams.length === 0 && <Row title="No streams yet" icon="info" last />}
              {d.streams.map((s, i) => <Row key={s.id} title={s.name} onPress={() => stream.show(s)} actions={[{ label: "Rename", onPress: () => stream.show(s) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${s.name}?`, undefined, "Remove", () => removeStream.run({ id: s.id })) }]} chevron={false} last={i === d.streams.length - 1} />)}
            </Group>
          </Section>
          {grade.value && <GradeSheet d={d} levelId={grade.value.levelId} grade={grade.value.grade} onClose={grade.close} />}
          {section.value && <SectionSheet d={d} gradeId={section.value.gradeId} section={section.value.section} onClose={section.close} />}
          {stream.value && <StreamSheet stream={stream.value === "new" ? null : stream.value} onClose={stream.close} />}
        </>
      )}
    </Page>
  );
}

function GradeSheet({ d, levelId, grade, onClose }: { d: Data; levelId: string; grade?: Grade; onClose: () => void }) {
  const f = useForm({ levelId, name: grade?.name ?? "", position: String(grade?.position ?? d.grades.length) });
  return (
    <FormSheet open onClose={onClose} title={grade ? "Edit grade" : "Add grade"} submitLabel="Save grade" success="Grade saved" action="setup.saveGrade" input={() => ({ id: grade?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <Select label="Level" value={f.values.levelId} options={d.levels.map((l) => ({ value: l.id, label: l.name }))} onChange={(v) => f.set("levelId", v)} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Name" placeholder="Grade 6" {...f.text("name")} error={errors.name} required /></View>
            <View style={{ width: 96 }}><TextField label="Order" keyboardType="number-pad" {...f.text("position")} error={errors.position} /></View>
          </View>
        </>
      )}
    </FormSheet>
  );
}

function SectionSheet({ d, gradeId, section, onClose }: { d: Data; gradeId: string; section?: SectionRow; onClose: () => void }) {
  const f = useForm({ name: section?.name ?? "", classTeacherId: section?.classTeacherId ?? "", roomId: section?.roomId ?? "" });
  return (
    <FormSheet open onClose={onClose} title={section ? "Edit section" : "Add section"} submitLabel="Save section" success="Section saved" action="setup.saveSection" input={() => ({ id: section?.id ?? "", gradeId, ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Section name" placeholder="A" {...f.text("name")} error={errors.name} required />
          <Select label="Class teacher" value={f.values.classTeacherId} options={[{ value: "", label: "Not assigned" }, ...d.staffOptions]} onChange={(v) => f.set("classTeacherId", v)} hint={d.staffOptions.length ? undefined : "Add staff first to choose a class teacher."} searchable />
          <Select label="Home room" value={f.values.roomId} options={[{ value: "", label: "Not assigned" }, ...d.roomOptions]} onChange={(v) => f.set("roomId", v)} />
        </>
      )}
    </FormSheet>
  );
}

function StreamSheet({ stream, onClose }: { stream: Stream | null; onClose: () => void }) {
  const f = useForm({ name: stream?.name ?? "" });
  return (
    <FormSheet open onClose={onClose} title={stream ? "Rename stream" : "Add stream"} submitLabel="Save" success="Stream saved" action="setup.saveStream" input={() => ({ id: stream?.id ?? "", ...f.values })}>
      {(errors) => <TextField label="Stream name" placeholder="Science" {...f.text("name")} error={errors.name} required />}
    </FormSheet>
  );
}
