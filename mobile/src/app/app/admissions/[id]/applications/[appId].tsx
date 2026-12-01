import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { STAGE_LABEL, STAGE_PILL, type Stage } from "@campus/core/admissions";
import { ApplicantFields, ApplicantGuardianFields, applicantValues } from "~/features/admissions/fields";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Banner, Button, Card, confirm, DateField, FormSheet, Page, Pill, Section, Select, SwitchRow, Text, TextField, TimeField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"admissions.application">>["data"]>;

export default function Application() {
  const { id, appId } = useLocalSearchParams<{ id: string; appId: string }>();
  const q = useLoad("admissions.application", { id, appId });
  return <Page q={q} title="Application">{(d) => <Detail key={d.app.id} d={d} />}</Page>;
}

function Detail({ d }: { d: Data }) {
  const { app } = d;
  const admit = useSheet();
  const stage = useAct("admissions.moveStage", { success: "Stage updated" });
  const details = useAct("admissions.saveApplication", { success: "Application saved" });
  const test = useAct("admissions.saveTest", { success: "Test saved" });
  const scholarship = useAct("admissions.setScholarship", { success: "Scholarship updated" });
  const f = useForm(applicantValues(app));
  const [notes, setNotes] = useState(app.notes ?? "");
  const t = useForm({ testDate: d.testDate ?? "", testTime: d.testTime, testScore: app.testScore === null ? "" : String(app.testScore) });
  const closed = app.stage === "admitted" || app.stage === "declined";
  const move = (next: Stage) => stage.run({ id: app.id, stage: next });
  return (
    <>
      <View style={{ gap: 8 }}>
        <Pill status={STAGE_PILL[app.stage]} label={STAGE_LABEL[app.stage]} style={{ alignSelf: "flex-start" }} />
        <Text v="headline3" accessibilityRole="header">{app.studentName}</Text>
        <Text v="body3" color="textSecondary">#{app.number} · {d.cycleName}</Text>
      </View>
      {!closed && <Button label="Admit" size="lg" icon="check-circle" onPress={() => admit.show()} block />}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {app.stage === "declined" && <Button label="Reopen" variant="secondary" onPress={() => move("applied")} grow />}
        {!closed && app.stage !== "offer" && <Button label="Make offer" variant="secondary" onPress={() => move("offer")} grow />}
        {!closed && <Button label="Decline" variant="danger" onPress={() => confirm(`Decline ${app.studentName}?`, app.guardianEmail ? "The guardian will be emailed that the application was declined." : "This moves the application to declined.", "Decline", () => move("declined"))} grow />}
      </View>
      {app.studentId && <Banner tone="success" action={<Button label="Open student" size="sm" variant="secondary" onPress={() => go(`/app/students/${app.studentId}`)} />}>Admitted and placed. The student record was created from this application.</Banner>}
      <Section title="Applicant" description="Admitting copies these details to the student record.">
        <Card><ApplicantFields f={f} grades={d.grades} streams={d.streams} errors={details.errors} /></Card>
      </Section>
      <Section title="Guardian" description="Gets an email at every stage change when an address is on file.">
        <Card><ApplicantGuardianFields f={f} errors={details.errors} /></Card>
      </Section>
      <Section title="Notes" description="Internal. Guardians never see these.">
        <Card>
          <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
          <Button label="Save changes" loading={details.pending} onPress={() => details.run({ id: app.id, notes, ...f.values })} block />
        </Card>
      </Section>
      <Section title="Entrance test" description="Scheduling a test moves the application to test scheduled. A score moves it to result.">
        <Card>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><DateField label="Test date" value={t.values.testDate} onChange={(v) => t.set("testDate", v)} error={test.errors.testDate} /></View>
            <View style={{ flex: 1 }}><TimeField label="Time" value={t.values.testTime} onChange={(v) => t.set("testTime", v)} error={test.errors.testTime} /></View>
          </View>
          <TextField label="Score" placeholder="78.5" keyboardType="decimal-pad" {...t.text("testScore")} error={test.errors.testScore} />
          <Button label="Save test" loading={test.pending} onPress={() => test.run({ id: app.id, ...t.values })} block />
        </Card>
      </Section>
      <Section title="Scholarship" description={`${d.scholarshipSeats} scholarship ${d.scholarshipSeats === 1 ? "seat" : "seats"} in this cycle. Awards beyond that are refused.`}>
        <Card><SwitchRow label="Awarded a scholarship" value={app.scholarship} onChange={(v) => scholarship.run({ id: app.id, scholarship: v })} /></Card>
      </Section>
      {admit.open && <AdmitSheet d={d} onClose={admit.close} />}
    </>
  );
}

function AdmitSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const matching = d.sections.filter((s) => !d.app.gradeId || s.gradeId === d.app.gradeId);
  const options = matching.length ? matching : d.sections;
  const f = useForm({ sectionId: options[0]?.value ?? "", streamId: d.app.streamId ?? "", rollNo: "" });
  const plusTwo = d.sections.find((s) => s.value === f.values.sectionId)?.plusTwo;
  return (
    <FormSheet open onClose={onClose} title={`Admit ${d.app.studentName}`} description="Creates the student record, links the guardian and places the student in a section for the current year." submitLabel="Admit student" success="Student admitted" action="admissions.admitApplication" input={() => ({ id: d.app.id, ...f.values, streamId: plusTwo ? f.values.streamId : "" })} onDone={(r) => go(`/app/students/${r.studentId}`)}>
      {(errors) => (
        <>
          <Select label="Section" value={f.values.sectionId} options={options} onChange={(v) => f.set("sectionId", v)} error={errors.sectionId} />
          {plusTwo && <Select label="Stream" value={f.values.streamId} options={[{ value: "", label: "Not set" }, ...d.streams]} onChange={(v) => f.set("streamId", v)} />}
          <TextField label="Roll no." placeholder="Next free number" keyboardType="number-pad" {...f.text("rollNo")} error={errors.rollNo} />
        </>
      )}
    </FormSheet>
  );
}
