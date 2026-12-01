import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { STATUS_LABEL, STATUS_PILL, type ExamStatus } from "@campus/core/exams";
import { formatTime } from "@campus/core/time";
import { ExamSheet } from "~/features/exams/exam-form";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Banner, Button, Card, confirm, DateField, Empty, FormSheet, Group, Page, Pill, Row, Section, SeeAll, Text, TextField, TimeField, ToggleChip, useForm, useSheet } from "~/ui";

const STAGE_COPY: Record<ExamStatus, string> = {
  draft: "Pick the grades and check full marks. Teachers can't enter marks yet.",
  marks_open: "Teachers can enter marks for the sections they teach. Lock each subject after you review it.",
  locked: "All marks are read-only. Publish to show results and email guardians.",
  published: "Results are visible to guardians.",
};

export default function ExamHub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("exams.header", { id });
  return (
    <Page q={q} title="Exam">
      {(h) => (
        <>
          <View style={{ gap: 8 }}>
            <Pill status={STATUS_PILL[h.status]} label={STATUS_LABEL[h.status]} style={{ alignSelf: "flex-start" }} />
            <Text v="headline3" accessibilityRole="header">{h.name}</Text>
            <Text v="body3" color="textSecondary">{[h.term, h.startsOn && `${formatBs(h.startsOn, "short")}${h.endsOn ? ` to ${formatBs(h.endsOn, "short")}` : ""}`].filter(Boolean).join(" · ") || "Dates not set"}</Text>
          </View>
          <Group>
            <Row title="Marks entry" icon="edit" onPress={() => go(`/app/exams/${id}/marks`)} />
            <Row title="Ledger" icon="layers" onPress={() => go(`/app/exams/${id}/ledger`)} />
            <Row title="Report cards" icon="file" onPress={() => go(`/app/exams/${id}/report-cards`)} last />
          </Group>
          {h.canSetup && <Setup id={id} />}
        </>
      )}
    </Page>
  );
}

type Setup = NonNullable<ReturnType<typeof useLoad<"exams.setup">>["data"]>;

function nepalParts(iso: string) {
  const shifted = new Date(new Date(iso).getTime() + 5.75 * 3_600_000).toISOString();
  return { day: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

function Setup({ id }: { id: string }) {
  const q = useLoad("exams.setup", { id });
  const [dialog, setDialog] = useState<"edit" | "grades" | "publish" | null>(null);
  const [editing, setEditing] = useState<Setup["rows"][number] | null>(null);
  const status = useAct("exams.setExamStatus", { success: "Exam updated" });
  const remove = useAct("exams.deleteExam", { success: "Exam deleted", onSuccess: () => router.back() });
  const lock = useAct("exams.lockExamSubject");
  const removeSubject = useAct("exams.removeExamSubject", { success: "Subject removed" });
  const d = q.data;
  if (!d) return null;
  const { exam, grades, rows } = d;
  const pub = exam.publishAt ? nepalParts(exam.publishAt) : null;
  const upcoming = exam.publishAt && new Date(exam.publishAt).getTime() > Date.now();
  const hasPlusTwo = rows.some((r) => grades.find((g) => g.id === r.gradeId)?.plusTwo);
  const inExam = [...new Set(rows.map((r) => r.gradeId))];
  const open = exam.status === "marks_open";
  const editable = exam.status === "draft" || open;
  return (
    <>
      <Section title={exam.status === "published" && pub ? `${upcoming ? "Publishes" : "Published"} on ${formatBs(pub.day)}` : "Stage"} description={`${pub && exam.status === "published" ? `${formatTime(pub.time)}. ` : ""}${STAGE_COPY[exam.status]}`}>
        <Card>
          {exam.status === "draft" && <Button label="Open marks entry" loading={status.pending} onPress={() => status.run({ id, to: "marks_open" })} block />}
          {open && (
            <>
              <Button label="Lock all marks" icon="lock" onPress={() => confirm("Lock all marks?", "Teachers can no longer change marks. You can reopen marks entry until you publish.", "Lock marks", () => status.run({ id, to: "locked" }), false)} block />
              <Button label="Back to draft" variant="secondary" loading={status.pending} onPress={() => status.run({ id, to: "draft" })} block />
            </>
          )}
          {exam.status === "locked" && (
            <>
              <Button label="Publish results" onPress={() => setDialog("publish")} block />
              <Button label="Reopen marks" variant="secondary" loading={status.pending} onPress={() => status.run({ id, to: "marks_open" })} block />
            </>
          )}
          {exam.status !== "published" && <Button label="Edit details" variant="secondary" icon="edit" onPress={() => setDialog("edit")} block />}
          {hasPlusTwo && <ExportInline id={id} name={exam.name} />}
          {exam.status === "draft" && <Button label="Delete exam" variant="ghost" icon="trash" onPress={() => confirm("Delete this exam?", "The exam and its subject list are removed. Exams with marks can't be deleted.", "Delete", () => remove.run({ id }))} />}
        </Card>
      </Section>
      <Section title="Grades and subjects" description="Full marks start from each subject's setup. Change them for this exam only." action={editable ? <SeeAll label="Add grades" icon="plus" onPress={() => setDialog("grades")} /> : undefined}>
        {rows.length === 0 ? (
          <Empty card module="exams" title="No grades added" body="Add the grades sitting this exam. Their subjects come in with full marks from setup." />
        ) : (
          grades.filter((g) => inExam.includes(g.id)).map((g) => {
            const list = rows.filter((r) => r.gradeId === g.id);
            return (
              <View key={g.id} style={{ gap: 12 }}>
                <Text v="title3">{g.name}</Text>
                <Group>
                  {list.map((r, i) => {
                    const frozen = r.locked || exam.status === "published";
                    return (
                      <Row
                        key={r.id}
                        title={r.name}
                        subtitle={`Theory ${r.theoryFull}${r.practicalFull ? ` · Practical ${r.practicalFull}` : ""}${r.heldOn ? ` · ${formatBs(r.heldOn, "short")}` : ""}`}
                        trailing={r.locked ? <Pill tone="neutral" label="Locked" /> : undefined}
                        onPress={frozen ? undefined : () => setEditing(r)}
                        actions={[
                          ...(open ? [{ label: r.locked ? "Unlock" : "Lock", onPress: () => lock.run({ id: r.id, locked: !r.locked }) }] : []),
                          ...(!frozen && !r.hasMarks ? [{ label: "Remove subject", destructive: true, onPress: () => removeSubject.run({ id: r.id }) }] : []),
                        ]}
                        last={i === list.length - 1}
                      />
                    );
                  })}
                </Group>
              </View>
            );
          })
        )}
      </Section>
      {dialog === "edit" && <ExamSheet open onClose={() => setDialog(null)} exam={exam} terms={d.terms} scales={d.scales} />}
      {dialog === "grades" && <GradesSheet id={id} grades={grades} inExam={inExam} onClose={() => setDialog(null)} />}
      {dialog === "publish" && <PublishSheet id={id} onClose={() => setDialog(null)} />}
      {editing && <SubjectSheet row={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ExportInline({ id, name }: { id: string; name: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text v="label2">NEB internal marks</Text>
      <ExportButton action="exams.exportNebInternal" input={{ examId: id }} filename={`neb-internal-marks-${name}`} />
    </View>
  );
}

function GradesSheet({ id, grades, inExam, onClose }: { id: string; grades: Setup["grades"]; inExam: string[]; onClose: () => void }) {
  const [picked, setPicked] = useState(inExam);
  return (
    <FormSheet open onClose={onClose} title="Add grades" description="Subjects linked to each grade are added with their full marks." submitLabel="Add grades" success="Grades added" action="exams.addExamGrades" input={() => ({ examId: id, gradeIds: picked })}>
      {(errors) => (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {grades.map((g) => <ToggleChip key={g.id} label={g.name} on={picked.includes(g.id)} onPress={() => setPicked((p) => (p.includes(g.id) ? p.filter((x) => x !== g.id) : [...p, g.id]))} />)}
          </View>
          {errors.gradeIds ? <Text v="body3" color="errorText">{errors.gradeIds}</Text> : null}
        </>
      )}
    </FormSheet>
  );
}

function PublishSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const f = useForm({ later: false, day: "", time: "08:00" });
  return (
    <FormSheet open onClose={onClose} title="Publish results" description="Guardians get an email when results go live." submitLabel="Publish" success="Results published" action="exams.publishExam" input={() => ({ id, publishAt: f.values.later && f.values.day ? `${f.values.day}T${f.values.time}` : "" })}>
      {(errors) => (
        <>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <ToggleChip label="Publish now" on={!f.values.later} onPress={() => f.set("later", false)} />
            <ToggleChip label="Schedule" on={f.values.later} onPress={() => f.set("later", true)} />
          </View>
          {f.values.later && (
            <>
              <DateField label="Day" value={f.values.day} onChange={(v) => f.set("day", v)} error={errors.publishAt} />
              <TimeField label="Time" value={f.values.time} onChange={(v) => f.set("time", v)} />
            </>
          )}
          <Banner tone="warning">After publishing, marks can't be reopened.</Banner>
        </>
      )}
    </FormSheet>
  );
}

function SubjectSheet({ row, onClose }: { row: Setup["rows"][number]; onClose: () => void }) {
  const f = useForm({ theoryFull: String(row.theoryFull), practicalFull: String(row.practicalFull), heldOn: row.heldOn ?? "" });
  return (
    <FormSheet open onClose={onClose} title={row.name} description="Full marks for this exam only." submitLabel="Save" success="Saved" action="exams.saveExamSubject" input={() => ({ id: row.id, theoryFull: Number(f.values.theoryFull), practicalFull: Number(f.values.practicalFull), heldOn: f.values.heldOn })}>
      {(errors) => (
        <>
          <TextField label="Theory full marks" keyboardType="number-pad" {...f.text("theoryFull")} error={errors.theoryFull} required />
          <TextField label="Practical full marks" keyboardType="number-pad" {...f.text("practicalFull")} error={errors.practicalFull} hint="Use 0 when there's no practical" />
          <DateField label="Exam date" value={f.values.heldOn} onChange={(v) => f.set("heldOn", v)} error={errors.heldOn} />
        </>
      )}
    </FormSheet>
  );
}
