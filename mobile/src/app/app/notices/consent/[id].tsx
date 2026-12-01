import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { ExportButton } from "~/lib/export";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, Empty, ListPage, Pill, Row, Text, ToggleChip } from "~/ui";

type Answer = "yes" | "no" | "none";

export default function ConsentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("notices.consentForm", { id });
  const [filter, setFilter] = useState<"all" | Answer>("all");
  const record = useAct("notices.recordConsent", { success: "Answer recorded" });
  return (
    <ListPage
      q={q}
      title="Consent slip"
      headerRight={q.data ? () => <ExportButton action="notices.exportConsent" input={{ id }} filename={`consent-${q.data!.form.title}`} /> : undefined}
      rows={(d) => d.rows.filter((r) => filter === "all" || r.answer === filter)}
      keyOf={(r) => r.id}
      search={(r) => `${r.name} ${r.admissionNo} ${r.section ?? ""}`}
      searchPlaceholder="Search students"
      header={(d) => {
        const count = (a: Answer) => d.rows.filter((r) => r.answer === a).length;
        return (
          <>
            <View style={{ gap: 8 }}>
              <Text v="headline3" accessibilityRole="header">{d.form.title}</Text>
              <Text v="body3" color="textSecondary">{d.form.label} · replies close {formatBs(d.form.closesOn)}</Text>
            </View>
            <Card><Text v="body1" selectable>{d.form.body}</Text></Card>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <ToggleChip label="Everyone" count={d.rows.length} on={filter === "all"} onPress={() => setFilter("all")} />
              <ToggleChip label="Yes" count={count("yes")} on={filter === "yes"} onPress={() => setFilter("yes")} />
              <ToggleChip label="No" count={count("no")} on={filter === "no"} onPress={() => setFilter("no")} />
              <ToggleChip label="No reply" count={count("none")} on={filter === "none"} onPress={() => setFilter("none")} />
            </View>
          </>
        );
      }}
      empty={<Empty module="notices" title="No one here" body="Try another filter." />}
      render={(r, last) => (
        <Row
          title={r.name}
          subtitle={[r.section, r.admissionNo].filter(Boolean).join(" · ")}
          meta={r.by ? `${r.by}${r.at ? ` · ${formatBs(r.at.slice(0, 10), "short")}` : ""}` : null}
          trailing={
            r.answer === "none" ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label="Yes" size="sm" variant="secondary" onPress={() => record.run({ formId: id, studentId: r.id, agreed: "yes" })} />
                <Button label="No" size="sm" variant="secondary" onPress={() => record.run({ formId: id, studentId: r.id, agreed: "no" })} />
              </View>
            ) : (
              <Pill status={r.answer === "yes" ? "approved" : "rejected"} label={r.answer === "yes" ? "Yes" : "No"} />
            )
          }
          last={last}
        />
      )}
    />
  );
}
