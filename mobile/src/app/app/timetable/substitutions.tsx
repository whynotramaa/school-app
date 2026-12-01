import { useState } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, DateField, Empty, Page, Pill, Select, Text } from "~/ui";

type Row = NonNullable<ReturnType<typeof useLoad<"timetable.substitutions">>["data"]>["rows"][number];

export default function Substitutions() {
  const [p, set] = useParams("on");
  const q = useLoad("timetable.substitutions", p);
  return (
    <Page q={q} title="Substitutions">
      {(d) => (
        <>
          <Card>
            <DateField label="Day" value={d.on} onChange={(v) => set({ on: v })} />
            <Text v="body3" color="textSecondary">{d.awayCount ? `${d.awayCount} teacher${d.awayCount > 1 ? "s" : ""} away on ${formatBs(d.on)}` : `Everyone is in on ${formatBs(d.on)}`}</Text>
          </Card>
          {d.rows.length === 0 ? <Empty module="timetable" title="No classes need cover" body="When a teacher's leave is approved, their periods for that day show up here." /> : d.rows.map((r) => <Cover key={r.slotId} row={r} on={d.on} />)}
        </>
      )}
    </Page>
  );
}

function Cover({ row, on }: { row: Row; on: string }) {
  const [staffId, setStaffId] = useState(row.freeStaff[0]?.value ?? "");
  const assign = useAct("timetable.assignSubstitute", { success: "Substitute assigned and notified" });
  const clear = useAct("timetable.removeSubstitution", { success: "Cover removed" });
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <Text v="label3" color="textTertiary">{row.period} · {formatTime(row.startsAt)}</Text>
        <Text v="title3">{row.subject} · {row.section}</Text>
        <Text v="body3" color="textSecondary">{row.absentTeacher ? `${row.absentTeacher} is away` : "Teacher away"}</Text>
      </View>
      {row.cover ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Pill status="approved" label={`Covered by ${row.cover.name}`} />
          <Button label="Change" size="sm" variant="ghost" loading={clear.pending} onPress={() => clear.run({ id: row.cover!.id })} />
        </View>
      ) : row.freeStaff.length ? (
        <>
          <Select label="Substitute" value={staffId} options={row.freeStaff} onChange={setStaffId} searchable />
          <Button label="Assign" loading={assign.pending} onPress={() => assign.run({ slotId: row.slotId, on, staffId, reason: null })} block />
        </>
      ) : (
        <Pill status="overdue" label="No one is free" style={{ alignSelf: "flex-start" }} />
      )}
    </Card>
  );
}
