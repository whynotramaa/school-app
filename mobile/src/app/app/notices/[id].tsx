import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { useAct, useLoad } from "~/lib/query";
import { Button, Card, Group, Page, Pill, Progress, Row, Section, SeeAll, Stat, StatGrid, Text, ToggleChip } from "~/ui";

export default function NoticeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("notices.detail", { id });
  const [filter, setFilter] = useState<"all" | "opened" | "never">("all");
  const ack = useAct("notices.acknowledgeNotice", { success: "Acknowledged" });
  const remind = useAct("notices.remindUnopened", { success: (r) => `Reminder queued for ${r.sent} ${r.sent === 1 ? "person" : "people"}` });
  const mark = useAct("notices.checkIn", { success: "Check-in recorded" });
  return (
    <Page q={q} title="Notice">
      {({ notice: n, canManage }) => {
        const opened = n.people.filter((p) => p.openedAt).length;
        const guardians = n.people.filter((p) => p.kind === "guardian");
        const safe = guardians.filter((p) => p.checkIn === "safe").length;
        const picked = guardians.filter((p) => p.checkIn === "picked_up").length;
        const rows = n.people.filter((p) => (filter === "opened" ? p.openedAt : filter === "never" ? !p.openedAt : true));
        return (
          <>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {n.emergency && <Pill status="overdue" label="Emergency" />}
                {n.scheduled && <Pill status="waiting" label="Scheduled" />}
              </View>
              <Text v="headline3" accessibilityRole="header">{n.title}</Text>
              <Text v="body3" color="textSecondary">{n.label} · {n.scheduled ? "Goes out" : "Published"} {formatBs(n.publishedAt.slice(0, 10))}</Text>
            </View>
            <Card>
              <Text v="body1" selectable>{n.body}</Text>
            </Card>
            {n.needsAck && !n.acknowledgedByMe && <Button label="Acknowledge" icon="check-circle" size="lg" loading={ack.pending} onPress={() => ack.run({ id: n.id })} block />}
            {n.needsAck && n.acknowledgedByMe && <Pill status="approved" label="You acknowledged this" style={{ alignSelf: "flex-start" }} />}
            {n.emergency && !canManage && <Button label="I'm safe" icon="check-circle" variant="secondary" loading={mark.pending} onPress={() => mark.run({ id: n.id, response: "safe" })} block />}
            {canManage && n.emergency && (
              <Section title="Check-in">
                <StatGrid>
                  <Stat label="Safe" value={safe} />
                  <Stat label="Picked up" value={picked} />
                  <Stat label="No response" value={guardians.length - safe - picked} />
                </StatGrid>
              </Section>
            )}
            {canManage && (
              <Section title="Read receipts" description={`${opened} of ${n.people.length} opened this notice in the app.`} action={n.people.length - opened > 0 && !n.scheduled ? <SeeAll label="Remind" icon="send" onPress={() => remind.run({ id: n.id })} /> : undefined}>
                <Progress value={opened} max={n.people.length} label="Opened" />
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <ToggleChip label="Everyone" count={n.people.length} on={filter === "all"} onPress={() => setFilter("all")} />
                  <ToggleChip label="Opened" count={opened} on={filter === "opened"} onPress={() => setFilter("opened")} />
                  <ToggleChip label="Never opened" count={n.people.length - opened} on={filter === "never"} onPress={() => setFilter("never")} />
                </View>
                <Group>
                  {rows.slice(0, 200).map((p, i) => (
                    <View key={p.key}>
                      <Row
                        title={p.name}
                        subtitle={p.detail || (p.kind === "staff" ? "Staff" : "Guardian")}
                        trailing={p.openedAt ? <Pill status="approved" label={n.needsAck && p.acknowledged ? "Acknowledged" : `Opened ${formatBs(p.openedAt.slice(0, 10), "short")}`} /> : p.hasLogin ? <Pill status="due" label="Never opened" /> : <Pill tone="neutral" label="No app login" />}
                        last={i === Math.min(rows.length, 200) - 1 && !(n.emergency && p.kind === "guardian" && !p.checkIn && p.guardianId)}
                      />
                      {n.emergency && p.kind === "guardian" && (p.checkIn ? (
                        <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}><Pill status="approved" label={p.checkIn === "safe" ? "Safe" : "Picked up"} style={{ alignSelf: "flex-start" }} /></View>
                      ) : p.guardianId ? (
                        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingBottom: 16 }}>
                          <Button label="Mark safe" size="sm" variant="secondary" onPress={() => mark.run({ id: n.id, response: "safe", guardianId: p.guardianId! })} />
                          <Button label="Picked up" size="sm" variant="secondary" onPress={() => mark.run({ id: n.id, response: "picked_up", guardianId: p.guardianId! })} />
                        </View>
                      ) : null)}
                    </View>
                  ))}
                </Group>
              </Section>
            )}
          </>
        );
      }}
    </Page>
  );
}
