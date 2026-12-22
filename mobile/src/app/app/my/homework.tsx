import { useState } from "react";
import { View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { useLoad } from "~/lib/query";
import { Card, Empty, FileLinks, ListPage, Pill, subjectHue, Text, ToggleChip, useHues } from "~/ui";

export default function MyHomework() {
  const q = useLoad("my.homework");
  const hues = useHues();
  const today = todayIso();
  const [upcoming, setUpcoming] = useState(true);
  return (
    <ListPage
      q={q}
      title="Homework"
      cards
      rows={(d) => d.rows.filter((r) => (upcoming ? r.dueOn >= today : r.dueOn < today))}
      keyOf={(r) => r.id}
      search={(r) => `${r.title} ${r.subject}`}
      searchPlaceholder="Search homework"
      header={() => (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <ToggleChip label="Due soon" on={upcoming} onPress={() => setUpcoming(true)} />
          <ToggleChip label="Past" on={!upcoming} onPress={() => setUpcoming(false)} />
        </View>
      )}
      empty={<Empty module="homework" title={upcoming ? "Nothing due" : "No past homework"} body="Homework from your teachers appears here." />}
      render={(r) => (
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text v="label3" style={{ color: hues[subjectHue(r.subject)].ink }}>{r.subject}{r.teacher ? ` · ${r.teacher}` : ""}</Text>
              <Text v="title3">{r.title}</Text>
            </View>
            <Pill tone={r.dueOn === today ? "warning" : r.dueOn < today ? "neutral" : "brand"} label={r.dueOn === today ? "Due today" : formatBs(r.dueOn, "short")} style={{ alignSelf: "flex-start" }} />
          </View>
          {r.body ? <Text v="body2" selectable>{r.body}</Text> : null}
          <FileLinks files={r.attachments} />
        </Card>
      )}
    />
  );
}
