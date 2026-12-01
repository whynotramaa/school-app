import { View } from "react-native";
import { useState } from "react";
import { studentOptions } from "~/features/students/picker";
import { ExportButton } from "~/lib/export";
import { useLoad } from "~/lib/query";
import { Banner, Button, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, SwitchRow, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"frontOffice.infirmary">>["data"]>;

export default function Infirmary() {
  const q = useLoad("frontOffice.infirmary");
  const log = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Infirmary"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <ExportButton action="frontOffice.exportInfirmary" input={{}} filename="infirmary" />
            <IconButton icon="plus" label="Log visit" onPress={() => log.show()} />
          </View>
        )}
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.student} ${r.admissionNo} ${r.complaint}`}
        empty={<Empty module="attendance" title="No infirmary visits yet" body="Log a visit and the guardian gets an email." action={<Button label="Log visit" icon="plus" onPress={() => log.show()} />} />}
        render={(r, last) => <Row title={r.student} subtitle={`${r.complaint} · ${r.action}`} meta={`${r.date} · ${r.admissionNo}`} trailing={<Pill status={r.sentHome ? "pending" : "approved"} label={r.sentHome ? "Sent home" : "Back to class"} />} chevron={false} last={last} />}
      />
      {log.open && q.data && <LogSheet d={q.data} onClose={log.close} />}
    </>
  );
}

function LogSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ studentId: "", complaint: "", action: "" });
  const [sentHome, setSentHome] = useState(false);
  const info = f.values.studentId ? d.health[f.values.studentId] : undefined;
  return (
    <FormSheet open onClose={onClose} title="Log infirmary visit" submitLabel="Log visit" success="Visit logged and guardian notified" action="frontOffice.logInfirmaryVisit" input={() => ({ ...f.values, sentHome })}>
      {(errors) => (
        <>
          <Select label="Student" placeholder="Choose a student" value={f.values.studentId} options={studentOptions(d.students)} onChange={(v) => f.set("studentId", v)} error={errors.studentId} searchable />
          {f.values.studentId ? (
            <Banner tone={info?.allergies || info?.medicalNotes ? "warning" : "info"} title="Health summary">
              {`Blood group: ${info?.bloodGroup || "Not recorded"}\nAllergies: ${info?.allergies || "None recorded"}\nMedical notes: ${info?.medicalNotes || "None recorded"}`}
            </Banner>
          ) : null}
          <TextField label="Complaint" placeholder="Headache and fever" {...f.text("complaint")} multiline error={errors.complaint} required />
          <TextField label="Action taken" placeholder="Paracetamol, rested 30 minutes" {...f.text("action")} multiline error={errors.action} required />
          <SwitchRow label="Sent home" value={sentHome} onChange={setSentHome} />
        </>
      )}
    </FormSheet>
  );
}
