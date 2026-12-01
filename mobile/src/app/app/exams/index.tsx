import { useState } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { STATUS_LABEL, STATUS_PILL, type ExamStatus } from "@campus/core/exams";
import { ExamSheet } from "~/features/exams/exam-form";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Empty, IconButton, ListPage, Pill, Row, ToggleChip, useSheet } from "~/ui";

export default function Exams() {
  const q = useLoad("exams.list");
  const [status, setStatus] = useState<ExamStatus | "all">("all");
  const create = useSheet();
  const d = q.data;
  return (
    <>
      <ListPage
        q={q}
        title="Exams"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <IconButton icon="award" label="CAS records" onPress={() => go("/app/exams/cas")} />
            {d?.canEdit && <IconButton icon="plus" label="Create exam" onPress={() => create.show()} />}
          </View>
        )}
        rows={(x) => x.rows.filter((r) => status === "all" || r.status === status)}
        keyOf={(r) => r.id}
        search={(r) => r.name}
        searchPlaceholder="Search exams"
        header={(x) => (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <ToggleChip label="All" count={x.rows.length} on={status === "all"} onPress={() => setStatus("all")} />
            {(Object.keys(STATUS_LABEL) as ExamStatus[]).map((s) => <ToggleChip key={s} label={STATUS_LABEL[s]} count={x.rows.filter((r) => r.status === s).length} on={status === s} onPress={() => setStatus(s)} />)}
          </View>
        )}
        empty={<Empty module="exams" title="No exams here" body={d?.canEdit ? "Create an exam, pick the grades that sit it, and open marks entry for teachers." : "Exams appear here once the coordinator opens them."} />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={[r.term, r.startsOn && `${formatBs(r.startsOn, "short")}${r.endsOn ? ` to ${formatBs(r.endsOn, "short")}` : ""}`].filter(Boolean).join(" · ") || "Dates not set"}
            trailing={<Pill status={STATUS_PILL[r.status]} label={STATUS_LABEL[r.status]} />}
            onPress={() => go(`/app/exams/${r.id}`)}
            last={last}
          />
        )}
      />
      {d?.canEdit && <ExamSheet open={create.open} onClose={create.close} terms={d.terms} scales={d.scales} />}
    </>
  );
}
