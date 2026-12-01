import { View } from "react-native";
import { LOW_ATTENDANCE } from "@campus/core/attendance";
import { DOT, Legend, MonthReport, type Mark } from "~/features/attendance/marks";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Card, Empty, Group, Page, Row, Segmented, Select, Text, useColors } from "~/ui";

type Kind = "section" | "student" | "low";

export default function AttendanceReports() {
  const [p, set] = useParams("view", "section", "month", "student");
  const q = useLoad("attendance.report", p);
  const d = q.data;
  const exp = !d ? null : d.view.kind === "section" ? ({ action: "attendance.exportSectionMonth", input: { sectionId: d.sectionId, month: d.month } } as const) : d.view.kind === "student" && d.view.studentId ? ({ action: "attendance.exportStudentMonth", input: { studentId: d.view.studentId, month: d.month } } as const) : d.view.kind === "low" ? ({ action: "attendance.exportLowAttendance", input: { month: d.month } } as const) : null;
  return (
    <Page q={q} title="Attendance reports" headerRight={exp ? () => <ExportButton action={exp.action} input={exp.input as never} filename={`attendance-${d!.view.kind}-${d!.month}`} /> : undefined}>
      {(d) => (
        <>
          <Segmented<Kind> label="Report" value={d.view.kind} onChange={(v) => set({ view: v, student: undefined })} options={[{ value: "section", label: "Section" }, { value: "student", label: "Student" }, { value: "low", label: "Low" }]} />
          <Card>
            {d.view.kind !== "low" && <Select label="Section" value={d.sectionId} options={d.sections} onChange={(v) => set({ section: v, student: undefined })} />}
            {d.view.kind === "student" && <Select label="Student" value={d.view.studentId} options={d.view.students} onChange={(v) => set({ student: v })} searchable />}
            <Select label="Month" value={d.month} options={d.months} onChange={(v) => set({ month: v })} />
          </Card>
          {d.view.kind === "section" && <SectionMonth view={d.view} />}
          {d.view.kind === "student" && (d.view.report ? <MonthReport report={d.view.report} /> : <Empty card module="attendance" title="No students in this section" body="Pick another section to see a student's attendance." />)}
          {d.view.kind === "low" && (
            <Group>
              {d.view.rows.length === 0 ? (
                <Row title={`Nobody is below ${LOW_ATTENDANCE}% this month`} icon="check-circle" iconColor="success" last />
              ) : (
                d.view.rows.map((r, i, all) => <Row key={r.studentId} title={r.name} subtitle={`${r.section} · ${r.absent} of ${r.total} absent`} trailing={<Text v="label1" color="errorText" num>{r.pct}%</Text>} onPress={() => go(`/app/students/${r.studentId}`)} last={i === all.length - 1} />)
              )}
            </Group>
          )}
        </>
      )}
    </Page>
  );
}

type SectionView = { days: { iso: string; day: number; off: boolean }[]; rows: { id: string; name: string; rollNo: number | null; pct: number | null; cells: Record<string, string> }[] };

function SectionMonth({ view }: { view: SectionView }) {
  const c = useColors();
  if (!view.rows.length) return <Empty module="attendance" title="No students to report on" body="Pick another section, or add students to this one first." />;
  return (
    <>
      <Legend />
      <Group>
        {view.rows.map((r, i) => (
          <View key={r.id} style={{ padding: 16, gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.borderSubtle }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text v="label1" numberOfLines={1} style={{ flex: 1 }}>{r.rollNo ? `${r.rollNo}. ` : ""}{r.name}</Text>
              <Text v="label1" num color={r.pct !== null && r.pct < LOW_ATTENDANCE ? "errorText" : "textPrimary"}>{r.pct === null ? "No data" : `${r.pct}%`}</Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }} accessible accessibilityLabel={`${r.name}, ${r.pct ?? "no"} percent`}>
              {view.days.map((d) => {
                const m = r.cells[d.iso] as Mark | undefined;
                return <View key={d.iso} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m ? c[DOT[m]] : d.off ? c.bgSecondary : c.borderModerate }} />;
              })}
            </View>
          </View>
        ))}
      </Group>
    </>
  );
}
