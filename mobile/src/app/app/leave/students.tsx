import { useState } from "react";
import { View } from "react-native";
import { openUrl } from "~/lib/files";
import { dates, StudentLeaveSheet } from "~/features/leave/request";
import { ExportButton } from "~/lib/export";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, Empty, IconButton, ListPage, Pill, Text, ToggleChip, useSheet } from "~/ui";

type Status = "waiting" | "approved" | "rejected";
const FILTERS: { value: Status | "all"; label: string }[] = [
  { value: "waiting", label: "Waiting" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Declined" },
  { value: "all", label: "All" },
];

export default function StudentLeave() {
  const q = useLoad("leave.students");
  const [filter, setFilter] = useState<Status | "all">("waiting");
  const [busy, setBusy] = useState<string | null>(null);
  const record = useSheet();
  const decide = useAct("leave.decideStudentLeave", { success: "Decision saved" });
  return (
    <>
      <ListPage
        q={q}
        title="Student leave"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <ExportButton action="leave.exportStudentLeaves" input={undefined} filename="student-leave" />
            {!!q.data?.students.length && <IconButton icon="plus" label="Record request" onPress={() => record.show()} />}
          </View>
        )}
        rows={(d) => d.rows.filter((r) => filter === "all" || r.status === filter)}
        keyOf={(r) => r.id}
        search={(r) => `${r.name} ${r.section ?? ""}`}
        searchPlaceholder="Search students"
        header={(d) => (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {FILTERS.map((f) => <ToggleChip key={f.value} label={f.label} count={f.value === "all" ? d.rows.length : d.rows.filter((r) => r.status === f.value).length} on={filter === f.value} onPress={() => setFilter(f.value)} />)}
          </View>
        )}
        empty={<Empty module="attendance" title="No requests here" body="When a guardian asks for leave, record it with their note. Approved leave fills in the roll call." />}
        cards
        render={(r) => (
          <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text v="title3">{r.name}</Text>
                  <Text v="body3" color="textSecondary">{[r.section, dates(r)].filter(Boolean).join(" · ")}</Text>
                </View>
                <Pill status={r.status} style={{ alignSelf: "flex-start" }} />
              </View>
              <Text v="body2">{r.reason}</Text>
              {r.attachmentUrl && <Button label="View attachment" variant="ghost" size="sm" icon="file" onPress={() => openUrl(r.attachmentUrl!)} />}
              {r.status === "waiting" && r.canDecide && (
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <Button label="Decline" variant="secondary" loading={decide.pending && busy === r.id} disabled={decide.pending && busy === r.id} onPress={() => { if (decide.pending) return; setBusy(r.id); decide.run({ id: r.id, status: "rejected" }); }} grow />
                  <Button label="Approve" loading={decide.pending && busy === r.id} disabled={decide.pending && busy === r.id} onPress={() => { if (decide.pending) return; setBusy(r.id); decide.run({ id: r.id, status: "approved" }); }} grow />
                </View>
              )}
          </Card>
        )}
      />
      {q.data && <StudentLeaveSheet open={record.open} onClose={record.close} students={q.data.students} />}
    </>
  );
}
