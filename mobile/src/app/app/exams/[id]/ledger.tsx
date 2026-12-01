import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatMark } from "@campus/core/grading";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Empty, ListPage, Pill, Row, Select, Sheet, Text, Button } from "~/ui";

type Data = NonNullable<NonNullable<ReturnType<typeof useLoad<"exams.ledger">>["data"]>>;
type LRow = Data["rows"][number];

export default function Ledger() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, set] = useParams("section");
  const q = useLoad("exams.ledger", { id, ...p });
  const [open, setOpen] = useState<LRow | null>(null);
  const d = q.data;
  return (
    <>
      <ListPage
        q={q}
        title="Ledger"
        headerRight={d?.canExport ? () => <ExportButton action="exams.exportLedger" input={{ examId: id, sectionId: d.sectionId }} filename="marks-ledger" /> : undefined}
        rows={(x) => (x ? [...x.rows].sort((a, b) => (a.rollNo ?? 999) - (b.rollNo ?? 999)) : [])}
        keyOf={(r) => r.studentId}
        search={(r) => r.name}
        searchPlaceholder="Search students"
        header={(x) => (x ? <Select label="Section" value={x.sectionId} options={x.sections} onChange={(v) => set({ section: v })} /> : null)}
        empty={<Empty module="exams" title={d ? "No students in this section" : "No sections yet"} body={d ? "Students appear once they're enrolled for this year." : "Add grades to this exam in setup first."} />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={`${r.rollNo ? `Roll ${r.rollNo} · ` : ""}${r.total == null ? "Pending" : `${formatMark(r.total)}/${r.full}`}${r.rank ? ` · Rank ${r.rank}` : ""}`}
            value={r.gpa == null ? "Pending" : r.gpa.toFixed(2)}
            trailing={r.ng ? <Pill tone="error" label="NG" /> : r.letter ? <Pill tone="brand" label={r.letter} /> : undefined}
            onPress={() => setOpen(r)}
            last={last}
          />
        )}
      />
      {d && (
        <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name} description={open ? `GPA ${open.gpa?.toFixed(2) ?? "pending"}${open.rank ? ` · Rank ${open.rank}` : ""}` : undefined} footer={open ? <Button label="Report card" icon="file" onPress={() => { setOpen(null); go(`/app/exams/${id}/report-cards?section=${d.sectionId}&student=${open.studentId}`); }} grow /> : undefined}>
          {open &&
            d.subjects.map((s) => {
              const c = open.cells[s.id];
              return (
                <View key={s.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 }}>
                  <Text v="label1" style={{ flex: 1 }}>{s.name}</Text>
                  <Text v="body2" color={!c ? "textTertiary" : c.absent || c.ng ? "errorText" : c.complete ? "textPrimary" : "textTertiary"} num>
                    {!c ? "n/a" : c.absent ? "Absent" : !c.complete ? "Pending" : `${formatMark(c.total)} · ${c.letter}`}
                  </Text>
                </View>
              );
            })}
        </Sheet>
      )}
    </>
  );
}
