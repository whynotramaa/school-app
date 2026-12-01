import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { ReadStatus } from "~/features/homework/read-status";
import { useLoad } from "~/lib/query";
import { Card, Fact, Facts, FileLinks, Page, Progress, Text } from "~/ui";

export default function HomeworkDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("homework.detail", { id });
  return (
    <Page q={q} title="Homework">
      {(d) => (
        <>
          <View style={{ gap: 8 }}>
            <Text v="label3" color="textTertiary">{d.section} · {d.subject}</Text>
            <Text v="headline3" accessibilityRole="header">{d.title}</Text>
          </View>
          <Card>
            <Facts>
              <Fact label="Due" value={formatBs(d.dueOn)} />
              <Fact label="Posted by" value={d.teacher ?? "Staff"} />
            </Facts>
            {d.body ? <Text v="body1" selectable>{d.body}</Text> : null}
            <FileLinks files={d.attachments} />
          </Card>
          <Card>
            <Text v="label2" color="textSecondary">{d.split.read.length} of {d.total} guardians read this</Text>
            <Progress value={d.split.read.length} max={d.total} label="Guardians who read" />
          </Card>
          <ReadStatus split={d.split} />
        </>
      )}
    </Page>
  );
}
