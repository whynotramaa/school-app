import { useState } from "react";
import { Linking, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { photo as cached } from "~/lib/image";
import { formatBs } from "@campus/core/bs";
import { GuardianFields, guardianValues, StudentFields, studentValues, type GuardianValues } from "~/features/students/fields";
import { StudentPanels } from "~/features/students/panels";
import { openUrl, pickDocument, pickImage } from "~/lib/files";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { asFile, type Upload } from "~/lib/rpc";
import { Avatar, Banner, Button, Card, confirm, DateField, Fact, Facts, FormSheet, Group, IconButton, Page, Pill, Press, Row, Section, SeeAll, Select, SwitchRow, Text, TextField, useForm } from "~/ui";
import { STUDENT_STATUS, STUDENT_STATUSES, type StudentStatus } from "@campus/core/students";

type Data = NonNullable<ReturnType<typeof useLoad<"students.detail">>["data"]>;
type Guardian = Data["guardians"][number];
type Dialog = "edit" | "section" | "status" | "guardian" | "document" | "invite" | null;

export default function StudentScreen() {
  const { id, sibling } = useLocalSearchParams<{ id: string; sibling?: string }>();
  const q = useLoad("students.detail", { id });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);
  const photo = useAct("students.uploadStudentPhoto", { success: "Photo updated" });
  const unlink = useAct("students.unlinkGuardian", { success: "Guardian removed" });
  const removeDoc = useAct("students.removeDocument", { success: "Document removed" });
  const close = () => setDialog(null);
  return (
    <Page q={q} title="Student">
      {(d) => {
        const { student: s, canEdit } = d;
        const changePhoto = async () => {
          const [file] = await pickImage();
          if (file) photo.run({ id: s.id, photo: asFile(file) });
        };
        return (
          <>
            <Card>
              <View style={{ alignItems: "center", gap: 12 }}>
                <Press onPress={canEdit ? changePhoto : undefined} disabled={!canEdit} accessibilityLabel={canEdit ? "Change photo" : s.name}>
                  {d.photoUrl ? <Image source={cached(d.photoUrl)} style={{ width: 96, height: 96, borderRadius: 48 }} /> : <Avatar name={s.name} gender={s.gender} size={96} />}
                </Press>
                <Text v="title1" center>{s.name}</Text>
                <Text v="body3" color="textSecondary">{d.sectionLabel ?? "Not placed this year"}{d.enrollment?.rollNo ? ` · Roll ${d.enrollment.rollNo}` : ""}</Text>
                <Pill status={STUDENT_STATUS[s.status].pill} label={STUDENT_STATUS[s.status].long} />
              </View>
              {canEdit && (
                <>
                  <Button label="Edit details" variant="secondary" icon="edit" onPress={() => setDialog("edit")} block />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button label="Move" size="sm" variant="ghost" icon="swap" onPress={() => setDialog("section")} grow />
                    <Button label={s.status === "active" ? "Leaving" : "Status"} size="sm" variant="ghost" icon="logout" onPress={() => setDialog("status")} grow />
                  </View>
                  {!s.userId && s.status === "active" && <Button label={s.email ? "Resend app invite" : "Invite to app"} size="sm" variant="ghost" icon="phone" onPress={() => setDialog("invite")} />}
                </>
              )}
            </Card>
            {sibling === "1" && <Banner tone="success" title="Sibling linked">This guardian already had a child at the school, so the two are now linked as siblings.</Banner>}
            {s.status !== "active" && <Banner tone="warning" title={`${STUDENT_STATUS[s.status].long}${s.leftOn ? ` on ${formatBs(s.leftOn)}` : ""}`}>{s.leftReason ?? "No reason recorded."}</Banner>}
            <Card>
              <Facts>
                <Fact label="Admission no." value={s.admissionNo} />
                {s.nameNe && <Fact label="Name in Nepali" value={s.nameNe} />}
                {s.gender && <Fact label="Gender" value={s.gender[0].toUpperCase() + s.gender.slice(1)} />}
                {s.dob && <Fact label="Date of birth" value={formatBs(s.dob)} />}
                {s.joinedOn && <Fact label="Joined" value={formatBs(s.joinedOn)} />}
                {s.bloodGroup && <Fact label="Blood group" value={s.bloodGroup} />}
                {s.houseId && <Fact label="House" value={d.houses.find((h) => h.value === s.houseId)?.label ?? ""} />}
                {s.address && <Fact label="Address" value={s.address} />}
                <Fact label="App access" value={s.userId ? "Signed in" : s.email ? `Invited, ${s.email}` : "Not invited"} />
              </Facts>
            </Card>
            {(s.allergies || s.medicalNotes) && <Banner tone="warning" title={s.allergies ? `Allergies: ${s.allergies}` : "Medical notes"}>{s.medicalNotes ?? ""}</Banner>}
            <Section title="Guardians" action={canEdit ? <SeeAll label="Add" icon="plus" onPress={() => setDialog("guardian")} /> : undefined}>
              <Group>
                {d.guardians.map((g, i) => (
                  <Row
                    key={g.linkId}
                    title={`${g.name}${g.isPrimary ? " · Primary" : ""}`}
                    subtitle={`${g.relation}${g.occupation ? ` · ${g.occupation}` : ""}`}
                    meta={[g.phone, g.email].filter(Boolean).join(" · ") || null}
                    leading={<Avatar name={g.name} size={40} />}
                    trailing={g.phone ? <IconButton icon="phone" label={`Call ${g.name}`} onPress={() => Linking.openURL(`tel:${g.phone}`)} /> : undefined}
                    actions={[
                      ...(g.email ? [{ label: "Email", onPress: () => Linking.openURL(`mailto:${g.email}`) }] : []),
                      ...(canEdit ? [{ label: "Edit", onPress: () => setEditingGuardian(g) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${g.name}?`, "They're unlinked from this student.", "Remove", () => unlink.run({ id: g.linkId })) }] : []),
                    ]}
                    chevron={false}
                    last={i === d.guardians.length - 1}
                  />
                ))}
                {d.guardians.length === 0 && <Row title="No guardians linked" icon="info" last />}
              </Group>
              {d.siblings.length > 0 && (
                <Group>
                  {d.siblings.map((x, i) => <Row key={x.id} title={x.name} subtitle="Sibling at school" icon="users" onPress={() => go(`/app/students/${x.id}`)} last={i === d.siblings.length - 1} />)}
                </Group>
              )}
            </Section>
            <StudentPanels id={id} />
            <Section title="Documents" action={canEdit ? <SeeAll label="Upload" icon="upload" onPress={() => setDialog("document")} /> : undefined}>
              <Group>
                {d.documents.length === 0 ? (
                  <Row title="No documents yet" subtitle="Birth certificate, transfer letter and previous marksheets live here." icon="file" last />
                ) : (
                  d.documents.map((doc, i) => (
                    <Row key={doc.id} title={doc.name} subtitle={`${Math.max(1, Math.round(doc.size / 1024))} KB`} icon="file" onPress={() => openUrl(doc.url)} actions={canEdit ? [{ label: "Remove", destructive: true, onPress: () => confirm(`Remove ${doc.name}?`, undefined, "Remove", () => removeDoc.run({ id: doc.id })) }] : undefined} last={i === d.documents.length - 1} />
                  ))
                )}
              </Group>
            </Section>
            {dialog === "edit" && <EditStudent d={d} onClose={close} />}
            {dialog === "section" && <MoveSection d={d} onClose={close} />}
            {dialog === "status" && <StatusSheet d={d} onClose={close} />}
            {dialog === "guardian" && <GuardianSheet studentId={s.id} onClose={close} />}
            {editingGuardian && <GuardianSheet studentId={s.id} guardian={editingGuardian} onClose={() => setEditingGuardian(null)} />}
            {dialog === "invite" && <InviteSheet d={d} onClose={close} />}
            {dialog === "document" && <DocumentSheet studentId={s.id} onClose={close} />}
          </>
        );
      }}
    </Page>
  );
}

function EditStudent({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm(studentValues(d.student));
  return (
    <FormSheet open onClose={onClose} title="Edit student" submitLabel="Save changes" success="Student updated" action="students.updateStudent" input={() => ({ id: d.student.id, ...f.values })}>
      {(errors) => <StudentFields f={f} houses={d.houses} errors={errors} />}
    </FormSheet>
  );
}

function MoveSection({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ sectionId: d.enrollment?.sectionId ?? d.sections[0]?.value ?? "", streamId: d.enrollment?.streamId ?? "", rollNo: d.enrollment?.rollNo ? String(d.enrollment.rollNo) : "" });
  const plusTwo = d.sections.find((s) => s.value === f.values.sectionId)?.plusTwo;
  return (
    <FormSheet open onClose={onClose} title="Move to another section" description="Attendance and marks already recorded stay with the old section." submitLabel="Move student" success="Section changed" action="students.changeSection" input={() => ({ studentId: d.student.id, ...f.values, streamId: plusTwo ? f.values.streamId : "" })}>
      {(errors) => (
        <>
          <Select label="Section" value={f.values.sectionId} options={d.sections} onChange={(v) => f.set("sectionId", v)} error={errors.sectionId} />
          {plusTwo && <Select label="Stream" value={f.values.streamId} options={d.streams} onChange={(v) => f.set("streamId", v)} />}
          <TextField label="Roll no." keyboardType="number-pad" {...f.text("rollNo")} error={errors.rollNo} />
        </>
      )}
    </FormSheet>
  );
}

function StatusSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ status: d.student.status as StudentStatus, leftOn: d.student.leftOn ?? "", leftReason: d.student.leftReason ?? "" });
  return (
    <FormSheet open onClose={onClose} title="Update enrollment status" submitLabel="Save status" success="Status updated" action="students.setStudentStatus" input={() => ({ id: d.student.id, ...f.values })}>
      {(errors) => (
        <>
          <Select label="Status" value={f.values.status} options={STUDENT_STATUSES.map((k) => ({ value: k, label: STUDENT_STATUS[k].long }))} onChange={(v) => f.set("status", v as StudentStatus)} />
          {f.values.status !== "active" && (
            <>
              <DateField label="Effective date" value={f.values.leftOn} onChange={(v) => f.set("leftOn", v)} error={errors.leftOn} />
              <TextField label="Reason or destination school" {...f.text("leftReason")} multiline />
            </>
          )}
        </>
      )}
    </FormSheet>
  );
}

function GuardianSheet({ studentId, guardian, onClose }: { studentId: string; guardian?: Guardian; onClose: () => void }) {
  const [g, setG] = useState<GuardianValues>(guardianValues(guardian ? { ...guardian, relation: guardian.relation } : {}));
  const [primary, setPrimary] = useState(false);
  if (guardian) {
    return (
      <FormSheet open onClose={onClose} title="Edit guardian" submitLabel="Save guardian" success="Guardian updated" action="students.updateGuardian" input={() => ({ id: guardian.id, studentId, guardian: g })}>
        {(errors) => <GuardianFields g={g} onChange={setG} errors={errors} />}
      </FormSheet>
    );
  }
  return (
    <FormSheet open onClose={onClose} title="Add guardian" submitLabel="Add guardian" success="Guardian added" action="students.addGuardian" input={() => ({ studentId, isPrimary: primary, guardian: g })}>
      {(errors) => (
        <>
          <GuardianFields g={g} onChange={setG} errors={errors} />
          <SwitchRow label="Make primary contact" hint="The primary guardian gets absence alerts and fee reminders first." value={primary} onChange={setPrimary} />
        </>
      )}
    </FormSheet>
  );
}

function InviteSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ email: d.student.email ?? "" });
  return (
    <FormSheet open onClose={onClose} title="Invite to the Campus app" description="The student signs in with a code sent to this email and sees their timetable, homework, results, fees and bus." submitLabel="Send invite" success="Invitation sent" action="students.inviteStudent" input={() => ({ id: d.student.id, ...f.values })}>
      {(errors) => <TextField label="Student's email" keyboardType="email-address" autoCapitalize="none" {...f.text("email")} error={errors.email} required />}
    </FormSheet>
  );
}

function DocumentSheet({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const f = useForm({ name: "" });
  const [file, setFile] = useState<Upload | null>(null);
  return (
    <FormSheet open onClose={onClose} title="Upload document" submitLabel="Upload" success="Document uploaded" action="students.uploadStudentDocument" input={() => ({ studentId, ...f.values, file: file ? asFile(file) : (undefined as never) })}>
      {(errors) => (
        <>
          <TextField label="Document name" placeholder="Birth certificate" {...f.text("name")} error={errors.name} required />
          {file ? <Row title={file.name} icon="file" trailing={<Button label="Change" size="sm" variant="ghost" onPress={async () => setFile((await pickDocument()) ?? file)} />} chevron={false} last /> : <Button label="Choose file" variant="secondary" icon="upload" onPress={async () => setFile(await pickDocument())} />}
          {errors.file ? <Text v="body3" color="errorText">{errors.file}</Text> : null}
        </>
      )}
    </FormSheet>
  );
}

