import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { INTAKE_LABEL, STAGE_LABEL, STAGE_PILL, STAGES, type Stage } from "@campus/core/admissions";
import { formatBs } from "@campus/core/bs";
import { ApplicantFields, ApplicantGuardianFields, applicantValues } from "~/features/admissions/fields";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Chips, Empty, FormSheet, Group, IconButton, ListPage, Pill, Row, Select, Text, useForm, useSheet, type Option } from "~/ui";

const place = (r: { gradeName: string | null; streamName: string | null }) => [r.gradeName, r.streamName].filter(Boolean).join(" · ") || "No grade yet";

export default function Pipeline() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cycle = useLoad("admissions.cycle", { id });
  const q = useLoad("admissions.pipeline", { id });
  const [stage, setStage] = useState<Stage | "">("");
  const [gradeId, setGradeId] = useState("");
  const add = useSheet();
  const move = useAct("admissions.moveStage", { success: "Stage updated" });
  const c = cycle.data;
  return (
    <>
      <ListPage
        q={q}
        title={c?.name ?? "Applications"}
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <ExportButton action="admissions.exportApplications" input={{ cycleId: id }} filename="applications" />
            <IconButton icon="plus" label="Add application" onPress={() => add.show()} />
          </View>
        )}
        rows={(d) => d.rows.filter((r) => (!stage || r.stage === stage) && (!gradeId || r.gradeId === gradeId)).sort((a, b) => b.number - a.number)}
        keyOf={(r) => r.id}
        search={(r) => `${r.studentName} ${r.guardianName} ${r.guardianPhone} ${r.number}`}
        searchPlaceholder="Search name, guardian or phone"
        header={(d) => (
          <>
            {c && <Text v="body3" color="textSecondary">{`${INTAKE_LABEL[c.intake]} · ${formatBs(c.opensOn)} to ${formatBs(c.closesOn)}${c.seats ? ` · ${c.seats} seats` : ""}`}</Text>}
            <Group>
              <Row title="Merit list" subtitle="Ranked by entrance test score" icon="award" onPress={() => go(`/app/admissions/${id}/merit`)} last />
            </Group>
            <Chips value={stage} options={[{ value: "", label: `All ${d.rows.length}` }, ...STAGES.map((s) => ({ value: s, label: `${STAGE_LABEL[s]} ${d.rows.filter((r) => r.stage === s).length}` }))]} onChange={(v) => setStage(v as Stage | "")} />
            <Select label="Grade" value={gradeId} options={[{ value: "", label: "All grades" }, ...d.grades]} onChange={setGradeId} />
          </>
        )}
        empty={<Empty module="academics" title="No applications" body="Applications from the public form appear here. You can also add an enquiry or application taken at the front desk." />}
        render={(r, last) => (
          <Row
            title={r.studentName}
            subtitle={`#${r.number} · ${place(r)}`}
            meta={[`${r.guardianName} ${r.guardianPhone}`, r.testScore !== null ? `Score ${r.testScore}` : null, r.scholarship ? "Scholarship" : null].filter(Boolean).join(" · ")}
            trailing={<Pill status={STAGE_PILL[r.stage]} label={STAGE_LABEL[r.stage]} />}
            onPress={() => go(`/app/admissions/${id}/applications/${r.id}`)}
            actions={r.stage === "admitted" ? undefined : STAGES.filter((s) => s !== r.stage && s !== "admitted").map((s) => ({ label: `Move to ${STAGE_LABEL[s].toLowerCase()}`, onPress: () => move.run({ id: r.id, stage: s }) }))}
            last={last}
          />
        )}
      />
      {add.open && q.data && <AddApplication cycleId={id} grades={q.data.grades} streams={q.data.streams} onClose={add.close} />}
    </>
  );
}

function AddApplication({ cycleId, grades, streams, onClose }: { cycleId: string; grades: Option[]; streams: Option[]; onClose: () => void }) {
  const f = useForm(applicantValues());
  const [stage, setStage] = useState<"enquiry" | "applied">("applied");
  return (
    <FormSheet open onClose={onClose} title="Add application" submitLabel="Add application" success="Application added" action="admissions.addApplication" input={() => ({ cycleId, stage, ...f.values })} onDone={(r) => go(`/app/admissions/${cycleId}/applications/${r.id}`)}>
      {(errors) => (
        <>
          <Select label="Add as" value={stage} options={[{ value: "enquiry", label: "Enquiry" }, { value: "applied", label: "Applied" }]} onChange={(v) => setStage(v as "applied")} />
          <ApplicantFields f={f} grades={grades} streams={streams} errors={errors} />
          <ApplicantGuardianFields f={f} errors={errors} />
        </>
      )}
    </FormSheet>
  );
}
