import { memo, useCallback, useEffect, useState } from "react";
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
  const [marks, setMarks] = useState(() => Object.fromEntries(d.rows.map((r) => [r.id, r.status])) as Record<string, Mark>);
  useEffect(() => setMarks(Object.fromEntries(d.rows.map((r) => [r.id, r.status])) as Record<string, Mark>), [d.rows]);
  const save = useAct("attendance.submitAttendance", { success: (r) => (r.absent ? `Attendance saved. ${r.absent} guardian alert${r.absent === 1 ? "" : "s"} queued` : "Attendance saved") });
  const onMark = useCallback((id: string, mark: Mark) => setMarks((m) => ({ ...m, [id]: mark })), []);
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
          {shown.map((r, i) => <Student key={r.id} row={r} divided={i > 0} mark={marks[r.id]} onMark={onMark} />)}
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

const Student = memo(function Student({ row, divided, mark, onMark }: { row: Data["rows"][number]; divided: boolean; mark: Mark; onMark: (id: string, mark: Mark) => void }) {
  const s = useStyles();
  const c = useColors();
  const tint = TINT[mark];
  return (
    <View style={[s.row, divided && s.rule, tint && { backgroundColor: c[tint] }]}>
      <View style={s.who}>
        <Avatar name={row.name} gender={row.gender} size={36} />
        <View style={{ flex: 1 }}>
          <Text v="label1" numberOfLines={1}>{row.name}</Text>
          {row.rollNo !== null && <Text v="label3" color="textTertiary">Roll {row.rollNo}</Text>}
        </View>
      </View>
      <MarkPicker name={row.name} value={mark} onChange={(k) => onMark(row.id, k)} />
    </View>
  );
});

const useStyles = themed((c) => ({
  row: { paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  rule: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
}));
