import { useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { studentOptions } from "~/features/students/picker";
import { ExportButton } from "~/lib/export";
import { useAct, useLoad } from "~/lib/query";
import { Avatar, Button, Card, Empty, FormSheet, IconButton, ListPage, Row, Select, Text, TextField, useForm, useSheet } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"frontOffice.gatePasses">>["data"]>;
type Pickup = { id: string; name: string; relation: string; phone: string | null; photoUrl: string | null };
const OTHER = "other";

export default function GatePasses() {
  const q = useLoad("frontOffice.gatePasses");
  const issue = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Gate passes"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <ExportButton action="frontOffice.exportGatePasses" input={{}} filename="gate-passes" />
            <IconButton icon="plus" label="Issue gate pass" onPress={() => issue.show()} />
          </View>
        )}
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.student} ${r.admissionNo} ${r.pickedUpBy}`}
        empty={<Empty module="attendance" title="No gate passes yet" body="Issue a pass when a student leaves early. The guardian gets an email." action={<Button label="Issue gate pass" icon="plus" onPress={() => issue.show()} />} />}
        render={(r, last) => <Row title={r.student} subtitle={`${r.reason} · picked up by ${r.pickedUpBy}`} meta={`${r.date} ${r.time}${r.issuer ? ` · ${r.issuer}` : ""}`} chevron={false} last={last} />}
      />
      {issue.open && q.data && <IssueSheet d={q.data} onClose={issue.close} />}
    </>
  );
}

function IssueSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ studentId: "", reason: "" });
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [who, setWho] = useState("");
  const [typed, setTyped] = useState("");
  const load = useAct("frontOffice.listPickups", { quiet: true, onSuccess: setPickups });
  const person = pickups.find((p) => p.id === who);
  const pickedUpBy = who === OTHER || !pickups.length ? typed : (person?.name ?? "");
  const choose = (id: string) => {
    f.set("studentId", id);
    setWho("");
    setPickups([]);
    if (id) load.run({ studentId: id });
  };
  return (
    <FormSheet open onClose={onClose} title="Issue gate pass" submitLabel="Issue pass" success="Gate pass issued and guardian notified" action="frontOffice.issueGatePass" input={() => ({ ...f.values, pickedUpBy })}>
      {(errors) => (
        <>
          <Select label="Student" placeholder="Choose a student" value={f.values.studentId} options={studentOptions(d.students)} onChange={choose} error={errors.studentId} searchable />
          <TextField label="Reason" placeholder="Doctor's appointment" {...f.text("reason")} multiline error={errors.reason} required />
          {f.values.studentId && pickups.length > 0 && (
            <Select label="Picked up by" placeholder="Choose a person" value={who} options={[...pickups.map((p) => ({ value: p.id, label: `${p.name} (${p.relation})` })), { value: OTHER, label: "Someone else" }]} onChange={setWho} error={who ? undefined : errors.pickedUpBy} />
          )}
          {person && (
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                {person.photoUrl ? <Image source={photo(person.photoUrl)} accessibilityLabel={`Photo of ${person.name}`} style={{ width: 88, height: 88, borderRadius: 16 }} /> : <Avatar name={person.name} size={88} />}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text v="label1">{person.name}</Text>
                  <Text v="body3" color="textSecondary">{person.relation}</Text>
                  {person.phone && <Text v="body3" color="textSecondary" num>{person.phone}</Text>}
                </View>
              </View>
            </Card>
          )}
          {f.values.studentId && !load.pending && (who === OTHER || !pickups.length) && (
            <TextField label="Person's name" placeholder="Ramesh Karki" value={typed} onChangeText={setTyped} hint={!pickups.length ? "No pickup persons are saved for this student." : undefined} error={errors.pickedUpBy} required />
          )}
        </>
      )}
    </FormSheet>
  );
}
