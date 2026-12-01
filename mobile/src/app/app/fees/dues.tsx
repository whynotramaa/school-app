import { View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Button, Empty, ListPage, Row } from "~/ui";

export default function Dues() {
  const q = useLoad("fees.dues");
  const remind = useAct("fees.sendReminders", { success: (r) => `${r.queued} reminders queued${r.noEmail ? `. ${r.noEmail} students have no guardian email` : ""}` });
  const today = todayIso();
  return (
    <ListPage
      q={q}
      title="Dues"
      headerRight={() => <ExportButton action="fees.exportReport" input={{ kind: "dues", from: today, to: today }} filename="dues" />}
      rows={(d) => d.rows}
      keyOf={(r) => r.studentId}
      search={(r) => `${r.student} ${r.admissionNo} ${r.guardian ?? ""}`}
      searchPlaceholder="Search student or guardian"
      header={(d) => {
        const overdue = d.rows.filter((r) => r.overdue > 0).map((r) => r.studentId);
        return d.rows.length > 0 ? <Button label={`Remind all overdue${overdue.length ? ` (${overdue.length})` : ""}`} variant="secondary" icon="send" loading={remind.pending} disabled={!overdue.length} onPress={() => remind.run({ studentIds: overdue })} block /> : <View />;
      }}
      empty={<Empty module="fees" title="Nothing outstanding" body="Every issued invoice is paid. Students who owe fees will appear here with their guardian's contact." />}
      render={(r, last) => (
        <Row
          title={r.student}
          subtitle={`${r.guardian ?? "No guardian"}${r.phone ? ` · ${r.phone}` : ""}`}
          meta={`${[r.section, r.admissionNo].filter(Boolean).join(" · ")} · oldest due ${formatBs(r.oldestDue, "short")}${r.overdue ? ` · ${r.overdue} overdue` : ""}`}
          paisa={r.outstanding}
          onPress={() => go(`/app/students/${r.studentId}`)}
          actions={[{ label: "Send reminder", onPress: () => remind.run({ studentIds: [r.studentId] }) }]}
          last={last}
        />
      )}
    />
  );
}
