import { formatBs } from "@campus/core/bs";
import { useLoad } from "~/lib/query";
import { Card, Empty, ListPage, Text } from "~/ui";

export default function MyDiary() {
  const q = useLoad("my.diary");
  return (
    <ListPage
      q={q}
      title="Class diary"
      cards
      rows={(d) => d.rows}
      keyOf={(r) => r.id}
      empty={<Empty module="homework" title="No diary notes yet" body="Notes from your class teacher appear here." />}
      render={(r) => (
        <Card>
          <Text v="label3" color="textTertiary">{formatBs(r.on)}{r.teacher ? ` · ${r.teacher}` : ""}</Text>
          <Text v="body1" selectable>{r.body}</Text>
        </Card>
      )}
    />
  );
}
