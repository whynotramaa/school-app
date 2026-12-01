import { useMemo, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { rankMerit, STAGE_LABEL } from "@campus/core/admissions";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Empty, ListPage, Pill, Row, Select, Text } from "~/ui";

export default function Merit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("admissions.merit", { id });
  const [gradeId, setGradeId] = useState("");
  const [streamId, setStreamId] = useState("");
  const d = q.data;
  const ranked = useMemo(() => (d ? rankMerit(d.rows.filter((r) => (!gradeId || r.gradeId === gradeId) && (!streamId || r.streamId === streamId))) : []), [d, gradeId, streamId]);
  return (
    <ListPage
      q={q}
      title="Merit list"
      headerRight={() => <ExportButton action="admissions.exportMerit" input={{ cycleId: id, gradeId, streamId }} filename="merit-list" />}
      rows={(x) => (x.rows.some((r) => r.testScore !== null) ? ranked : [])}
      keyOf={(r) => r.id}
      header={(x) => (
        <>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><Select label="Grade" value={gradeId} options={[{ value: "", label: "All grades" }, ...x.grades]} onChange={setGradeId} /></View>
            <View style={{ flex: 1 }}><Select label="Stream" value={streamId} options={[{ value: "", label: "All streams" }, ...x.streams]} onChange={setStreamId} /></View>
          </View>
          <Text v="body3" color="textSecondary">{x.scholarshipSeats} scholarship {x.scholarshipSeats === 1 ? "seat" : "seats"} in this cycle</Text>
        </>
      )}
      empty={d?.rows.some((r) => r.testScore !== null) ? <Empty module="exams" title="No scored applications match" body="Change the grade or stream filter." /> : <Empty module="exams" title="No test scores yet" body="Enter entrance test scores on each application. The merit list ranks them from highest to lowest." />}
      render={(r, last) => (
        <Row
          leading={<Text v="title2" num style={{ minWidth: 32, textAlign: "center" }}>{r.rank}</Text>}
          title={r.studentName}
          subtitle={`#${r.number} · ${[r.gradeName, r.streamName].filter(Boolean).join(" · ") || "No grade"} · ${STAGE_LABEL[r.stage]}`}
          meta={[d && r.rank <= d.scholarshipSeats ? "Within scholarship seats" : null, r.scholarship ? "Scholarship awarded" : null].filter(Boolean).join(" · ") || null}
          value={String(r.testScore)}
          trailing={r.scholarship ? <Pill status="approved" label="Awarded" /> : undefined}
          onPress={() => go(`/app/admissions/${id}/applications/${r.id}`)}
          last={last}
        />
      )}
    />
  );
}
