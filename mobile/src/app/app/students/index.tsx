import { useState } from "react";
import { View } from "react-native";
import { GuardianFields, guardianValues, StudentFields, studentValues } from "~/features/students/fields";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Avatar, Button, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, Text, TextField, ToggleChip, useForm, useSheet } from "~/ui";
import { STUDENT_STATUS, STUDENT_STATUSES, type StudentStatus } from "@campus/core/students";

type Data = NonNullable<ReturnType<typeof useLoad<"students.list">>["data"]>;

export default function Students() {
  const q = useLoad("students.list");
  const [status, setStatus] = useState<StudentStatus>("active");
  const [sectionId, setSectionId] = useState("");
  const create = useSheet();
  const d = q.data;
  return (
    <>
      <ListPage
        q={q}
        title="Students"
        headerRight={d?.canEdit ? () => (
          <View style={{ flexDirection: "row" }}>
            <IconButton icon="upload" label="Import from Excel" onPress={() => go("/app/students/import")} />
            <IconButton icon="plus" label="Add student" onPress={() => create.show()} />
          </View>
        ) : undefined}
        rows={(x) => x.rows.filter((r) => r.status === status && (!sectionId || r.sectionId === sectionId))}
        keyOf={(r) => r.id}
        search={(r) => `${r.name} ${r.admissionNo} ${r.guardian ?? ""} ${r.phone ?? ""}`}
        searchPlaceholder="Name, admission no. or phone"
        header={(x) => (
          <>
            <Select label="Section" placeholder="All sections" value={sectionId} options={[{ value: "", label: "All sections" }, ...x.sections]} onChange={setSectionId} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {STUDENT_STATUSES.map((s) => <ToggleChip key={s} label={STUDENT_STATUS[s].label} count={x.rows.filter((r) => r.status === s).length} on={status === s} onPress={() => setStatus(s)} />)}
            </View>
          </>
        )}
        empty={<Empty module="academics" title="No students here" body={d?.canEdit ? "Add a student, or import your whole school from one Excel sheet." : "Students in your sections appear here."} action={d?.canEdit && !d.sections.length ? <Button label="Set up sections" onPress={() => go("/app/setup/structure")} /> : undefined} />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={`${r.section ?? "Not placed"}${r.rollNo ? ` · Roll ${r.rollNo}` : ""} · ${r.admissionNo}`}
            meta={r.guardian ? `${r.guardian}${r.phone ? ` · ${r.phone}` : ""}` : null}
            leading={<Avatar name={r.name} gender={r.gender} size={40} />}
            trailing={r.status !== "active" ? <Pill status={STUDENT_STATUS[r.status].pill} label={STUDENT_STATUS[r.status].label} /> : undefined}
            onPress={() => go(`/app/students/${r.id}`)}
            last={last}
          />
        )}
      />
      {d?.canEdit && <AddStudent open={create.open} onClose={create.close} d={d} />}
    </>
  );
}

function AddStudent({ open, onClose, d }: { open: boolean; onClose: () => void; d: Data }) {
  const f = useForm(studentValues());
  const [place, setPlace] = useState({ sectionId: d.sections[0]?.value ?? "", streamId: "", rollNo: "" });
  const [guardian, setGuardian] = useState(guardianValues());
  const plusTwo = d.sections.find((s) => s.value === place.sectionId)?.plusTwo;
  return (
    <FormSheet open={open} onClose={onClose} title="Add student" submitLabel="Add student" success="Student added" action="students.createStudent" input={() => ({ ...f.values, ...place, streamId: plusTwo ? place.streamId : "", guardian })} onDone={(r) => { f.reset(); setGuardian(guardianValues()); go(`/app/students/${r.id}`); }}>
      {(errors) => (
        <>
          <StudentFields f={f} houses={d.houses} errors={errors} />
          <Text v="title3">Class</Text>
          <Select label="Section" value={place.sectionId} options={d.sections} onChange={(v) => setPlace((p) => ({ ...p, sectionId: v }))} error={errors.sectionId} />
          {plusTwo && <Select label="Stream" value={place.streamId} options={d.streams} onChange={(v) => setPlace((p) => ({ ...p, streamId: v }))} />}
          <TextField label="Roll no." keyboardType="number-pad" value={place.rollNo} onChangeText={(v) => setPlace((p) => ({ ...p, rollNo: v }))} error={errors.rollNo} />
          <Text v="title3">Guardian</Text>
          <GuardianFields g={guardian} onChange={setGuardian} errors={errors} />
        </>
      )}
    </FormSheet>
  );
}
