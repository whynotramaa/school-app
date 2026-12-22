import { useState } from "react";
import { Linking, View } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { formatBs } from "@campus/core/bs";
import { ACADEMIC, FINANCE, RECORDS, TEACHING } from "@campus/core/roles";
import { useCan } from "~/lib/account";
import { pickImage } from "~/lib/files";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { asFile, type Upload } from "~/lib/rpc";
import { Avatar, Button, confirm, Empty, FormSheet, Group, IconButton, Row, Section, SeeAll, Stat, StatGrid, TextField, useForm, useSheet } from "~/ui";
import { FeesBlock, ResultsBlock } from "./records";

export function StudentPanels({ id }: { id: string }) {
  const can = useCan();
  return (
    <>
      <Attendance id={id} />
      {can(TEACHING) && <Results id={id} />}
      {can(FINANCE) && <Fees id={id} />}
      {can(RECORDS) && <Pickup id={id} />}
    </>
  );
}

function Attendance({ id }: { id: string }) {
  const can = useCan();
  const q = useLoad("students.attendance", { id });
  const d = q.data;
  if (!d) return null;
  return (
    <Section title="Attendance this month" action={can(TEACHING) && d.sectionId ? <SeeAll label="Reports" onPress={() => go(`/app/attendance/reports?view=student&section=${d.sectionId}&student=${id}&month=${d.month}`)} /> : undefined}>
      <StatGrid>
        <Stat label="Attendance" value={d.report.pct === null ? "No data" : `${d.report.pct}%`} />
        <Stat label="Present" value={d.report.present} />
        <Stat label="Late" value={d.report.late} />
        <Stat label="Absent" value={d.report.absent} />
      </StatGrid>
      <Group>
        {d.absences.length === 0 ? <Row title="No absences this month" icon="check-circle" iconColor="success" last /> : d.absences.map((a, i) => <Row key={a.id} title={formatBs(a.on)} subtitle={a.period ? `${a.period}${a.subject ? ` · ${a.subject}` : ""}` : "Whole day"} icon="x-circle" iconColor="error" last={i === d.absences.length - 1} />)}
      </Group>
    </Section>
  );
}

function Results({ id }: { id: string }) {
  const can = useCan();
  const q = useLoad("students.results", { id });
  if (!q.data) return null;
  return (
    <Section title="Results">
      <ResultsBlock results={q.data} onExam={can(ACADEMIC) ? (r) => go(`/app/exams/${r.exam.id}/report-cards?section=${r.exam.sectionId}&student=${id}`) : undefined} />
    </Section>
  );
}

function Fees({ id }: { id: string }) {
  const q = useLoad("students.fees", { id });
  if (!q.data) return null;
  return (
    <Section title="Fees">
      <FeesBlock owing={q.data.owing} invoices={q.data.invoices} onInvoice={(inv) => go(`/app/fees/invoices/${inv}`)} />
    </Section>
  );
}

function Pickup({ id }: { id: string }) {
  const q = useLoad("students.pickup", { id });
  const add = useSheet();
  const remove = useAct("pickup.removePickupPerson", { success: "Pickup person removed" });
  if (!q.data) return null;
  return (
    <Section title="Authorized pickup" description="Only these people can collect the student at the gate." action={<SeeAll label="Add" icon="plus" onPress={() => add.show()} />}>
      {q.data.length === 0 ? (
        <Empty card module="transport" title="Nobody added yet" body="Add the people allowed to pick up this student, with a photo for the gate." />
      ) : (
        <Group>
          {q.data.map((p, i) => (
            <Row
              key={p.id}
              title={p.name}
              subtitle={[p.relation, p.phone].filter(Boolean).join(" · ")}
              leading={p.photoUrl ? <Image source={photo(p.photoUrl)} style={{ width: 44, height: 44, borderRadius: 22 }} /> : <Avatar name={p.name} size={44} />}
              trailing={p.phone ? <IconButton icon="phone" label={`Call ${p.name}`} onPress={() => Linking.openURL(`tel:${p.phone}`)} /> : undefined}
              actions={[{ label: "Remove", destructive: true, onPress: () => confirm(`Remove ${p.name}?`, "They won't be allowed to pick up the student.", "Remove", () => remove.run({ id: p.id })) }]}
              chevron={false}
              last={i === q.data!.length - 1}
            />
          ))}
        </Group>
      )}
      <AddPickup open={add.open} onClose={add.close} studentId={id} />
    </Section>
  );
}

function AddPickup({ open, onClose, studentId }: { open: boolean; onClose: () => void; studentId: string }) {
  const f = useForm({ name: "", relation: "", phone: "" });
  const [photo, setPhoto] = useState<Upload | null>(null);
  return (
    <FormSheet open={open} onClose={onClose} title="Add pickup person" submitLabel="Add person" success="Pickup person added" action="pickup.addPickupPerson" input={() => ({ studentId, ...f.values, photo: photo ? asFile(photo) : undefined })} onDone={() => { f.reset(); setPhoto(null); }}>
      {(errors) => (
        <>
          <View style={{ alignItems: "center", gap: 12 }}>
            {photo ? <Image source={photo.uri} style={{ width: 96, height: 96, borderRadius: 48 }} /> : <Avatar name={f.values.name || "?"} size={96} />}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Button label="Take photo" size="sm" variant="secondary" icon="camera" onPress={async () => setPhoto((await pickImage({ camera: true }))[0] ?? photo)} />
              <Button label="Choose" size="sm" variant="ghost" icon="image" onPress={async () => setPhoto((await pickImage())[0] ?? photo)} />
            </View>
          </View>
          <TextField label="Name" placeholder="Ramesh Karki" {...f.text("name")} error={errors.name} required />
          <TextField label="Relation" placeholder="Uncle" {...f.text("relation")} error={errors.relation} required />
          <TextField label="Phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...f.text("phone")} error={errors.phone} />
        </>
      )}
    </FormSheet>
  );
}
