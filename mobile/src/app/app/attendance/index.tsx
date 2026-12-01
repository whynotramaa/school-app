import { useEffect, useState } from "react";
import { View } from "react-native";
import { LABEL, MarkPicker, ORDER, TINT, type Mark } from "~/features/attendance/marks";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useAct, useLoad } from "~/lib/query";
import { Avatar, Banner, TextField, Button, Card, DateField, Empty, FactRow, Group, IconButton, Page, Section, SeeAll, Select, Text, themed, useColors, type Option } from "~/ui";

export default function RollCall() {
  const [p, set] = useParams("section", "on", "period");
  const q = useLoad("attendance.rollCall", p);
  return (
    <Page q={q} title="Attendance" headerRight={() => <IconButton icon="chart" label="Attendance reports" onPress={() => go("/app/attendance/reports")} />}>
      {(d) =>
        !d ? (
          <Empty module="attendance" title="No sections yet" body="Ask the coordinator to make you a class teacher or assign you a subject." />
        ) : (
          <Sheet d={d} set={set} key={`${d.sectionId}${d.on}${d.periodId}`} />
        )
      }
    </Page>
  );
}

type Data = NonNullable<ReturnType<typeof useLoad<"attendance.rollCall">>["data"]>;

function Sheet({ d, set }: { d: Data; set: (p: { section?: string; on?: string; period?: string }) => void }) {
  const s = useStyles();
  const c = useColors();
  const [marks, setMarks] = useState(() => Object.fromEntries(d.rows.map((r) => [r.id, r.status])) as Record<string, Mark>);
  useEffect(() => setMarks(Object.fromEntries(d.rows.map((r) => [r.id, r.status])) as Record<string, Mark>), [d.rows]);
  const save = useAct("attendance.submitAttendance", { success: (r) => (r.absent ? `Attendance saved. ${r.absent} guardian alert${r.absent === 1 ? "" : "s"} queued` : "Attendance saved") });
  const [find, setFind] = useState("");
  const shown = d.rows.filter((r) => r.name.toLowerCase().includes(find.trim().toLowerCase()));
  const counts = ORDER.map((k) => [k, d.rows.filter((r) => marks[r.id] === k).length] as const);

  const controls = (
    <Card>
      <Select label="Section" value={d.sectionId} options={d.sections} onChange={(v) => set({ section: v, period: undefined })} />
      <DateField label="Date" value={d.on} onChange={(v) => set({ on: v })} />
      {d.periodWise && d.periods.length > 0 && <Select label="Period" value={d.periodId} options={d.periods as Option[]} onChange={(v) => set({ period: v })} />}
    </Card>
  );

  if (d.periodWise && !d.periodId) return <>{controls}<Empty module="attendance" title="No periods this day" body="This section has no timetable periods on the chosen day that you can take attendance for." /></>;
  if (!d.rows.length) return <>{controls}<Empty module="attendance" title="No students in this section" body="Add students to this section, then come back to take attendance." /></>;

  return (
    <>
      {controls}
      {d.notice && <Banner tone="info">{d.notice}</Banner>}
      {d.submitted && <Banner tone="info">{`Attendance is already saved for this ${d.periodWise ? "period" : "day"}. Changes you make are logged.`}</Banner>}
      <Card padded={false} style={{ paddingVertical: 20 }}>
        <FactRow items={counts.map(([k, n]) => ({ label: LABEL[k], value: n }))} />
      </Card>
      <Section title="Students" description="Tap Absent twice to mark late." action={<SeeAll label="All present" icon="check" onPress={() => { setMarks(Object.fromEntries(d.rows.map((r) => [r.id, r.status === "leave" ? "leave" : "present"]))); }} />}>
        {d.rows.length > 6 && <TextField value={find} onChangeText={setFind} placeholder="Search students" icon="search" autoCorrect={false} accessibilityLabel="Search students" />}
        <Group>
          {shown.map((r, i) => (
            <View key={r.id} style={[s.row, i > 0 && s.rule, TINT[marks[r.id]] && { backgroundColor: c[TINT[marks[r.id]]!] }]}>
              <View style={s.who}>
                <Avatar name={r.name} gender={r.gender} size={36} />
                <View style={{ flex: 1 }}>
                  <Text v="label1" numberOfLines={1}>{r.name}</Text>
                  {r.rollNo !== null && <Text v="label3" color="textTertiary">Roll {r.rollNo}</Text>}
                </View>
              </View>
              <MarkPicker name={r.name} value={marks[r.id]} onChange={(k) => setMarks((m) => ({ ...m, [r.id]: k }))} />
            </View>
          ))}
        </Group>
      </Section>
      <Button
        label={d.submitted ? "Update attendance" : "Submit attendance"}
        size="lg"
        loading={save.pending}
        onPress={() => save.run({ sectionId: d.sectionId, on: d.on, periodId: d.periodId, marks: d.rows.map((r) => ({ studentId: r.id, status: marks[r.id] })) })}
        block
      />
    </>
  );
}

const useStyles = themed((c) => ({
  row: { paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  rule: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
}));
