import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { formatMark, type SubjectResult } from "@campus/core/grading";
import { CAS_RATINGS as RATINGS, REPORT_TITLES as TITLES } from "@campus/core/exams";
import { Card, Divider, Fact, Facts, Text, useColors } from "~/ui";


type Data = {
  examName: string;
  termName: string | null;
  yearBs: number;
  kind: keyof typeof TITLES;
  sectionLabel: string;
  student: { name: string; admissionNo: string; rollNo: number | null; dob: string | null };
  subjects: { id: string; name: string; code: string | null; creditHours: number | null; result: SubjectResult }[];
  overall: { gpa: number | null; letter: string; ng: boolean; complete: boolean; percent: number };
  rank: number | null;
  attendance: { present: number; total: number } | null;
  cas: { subject: string; indicator: string; rating: number }[];
};

export function ReportCardView({ data }: { data: Data }) {
  const c = useColors();
  const { student, subjects, overall, kind } = data;
  const graded = kind === "plus_two" || kind === "secondary";
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <Text v="label3" color="textTertiary">{TITLES[kind].toUpperCase()}</Text>
        <Text v="title1">{student.name}</Text>
        <Text v="body3" color="textSecondary">{data.examName}{data.termName ? ` · ${data.termName}` : ""} · BS {data.yearBs}</Text>
      </View>
      <Facts>
        <Fact label="Class" value={data.sectionLabel} />
        <Fact label={kind === "plus_two" ? "Symbol no." : "Admission no."} value={student.admissionNo} />
        {student.rollNo !== null && <Fact label="Roll no." value={String(student.rollNo)} />}
        {student.dob && <Fact label="Date of birth" value={formatBs(student.dob)} />}
      </Facts>
      <Divider />
      {subjects.map(({ id, name, code, creditHours, result: r }) => (
        <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text v="label1">{code ? `${code} ` : ""}{name}</Text>
            <Text v="body3" color="textSecondary">
              {r.absent
                ? "Absent"
                : graded
                  ? [r.theoryFull ? `Theory ${formatMark(r.theory)}/${r.theoryFull}` : null, r.practicalFull ? `${kind === "plus_two" ? "Internal" : "Practical"} ${formatMark(r.practical)}/${r.practicalFull}` : null, creditHours ? `${creditHours} CH` : null].filter(Boolean).join(" · ")
                  : r.complete ? `${formatMark(r.total)} of ${r.full}${r.remark ? ` · ${r.remark}` : ""}` : `Out of ${r.full}`}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text v="title3" color={r.ng ? "errorText" : "textPrimary"}>{r.letter || "-"}</Text>
            {graded && r.gpa !== null && <Text v="label3" color="textTertiary" num>{r.gpa.toFixed(2)}</Text>}
          </View>
        </View>
      ))}
      <Divider />
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 12 }}>
        {[["GPA", overall.gpa?.toFixed(2) ?? "Pending"], ["Grade", overall.letter || "Pending"], ["Percent", overall.complete ? `${overall.percent}%` : "Pending"], ["Rank", data.rank ? String(data.rank) : "Not ranked"]].map(([l, v]) => (
          <View key={l} style={{ width: "50%", gap: 4 }}>
            <Text v="label3" color="textTertiary">{l}</Text>
            <Text v="title2" num>{v}</Text>
          </View>
        ))}
      </View>
      {overall.ng && (
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: c.errorTint }}>
          <Text v="body3" color="errorText">Not graded in {subjects.filter((s) => s.result.ng).map((s) => s.name).join(", ")}. Each theory and practical component needs at least 35 percent.</Text>
        </View>
      )}
      {data.attendance && <Text v="body3" color="textSecondary">Attendance {data.attendance.present} of {data.attendance.total} days</Text>}
      {data.cas.length > 0 && (
        <>
          <Divider />
          <Text v="label1">Continuous assessment</Text>
          {data.cas.map((x) => (
            <View key={`${x.subject}${x.indicator}`} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text v="body3" style={{ flex: 1 }}>{x.subject} · {x.indicator}</Text>
              <Text v="label2" color="brandText">{RATINGS[x.rating]}</Text>
            </View>
          ))}
        </>
      )}
    </Card>
  );
}
