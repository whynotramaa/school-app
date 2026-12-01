import { useState } from "react";
import { View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { HomeworkSheet } from "~/features/homework/form";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { Button, confirm, Empty, IconButton, ListPage, Pill, Row, ToggleChip } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"homework.list">>["data"]>;
type HW = Data["rows"][number];

export default function Homework() {
  const q = useLoad("homework.list");
  const today = todayIso();
  const [upcoming, setUpcoming] = useState(true);
  const [editing, setEditing] = useState<HW | "new" | null>(null);
  const remove = useAct("homework.removeHomework", { success: "Homework removed" });
  const d = q.data;
  const actions = (r: HW) =>
    r.canEdit
      ? [
          { label: "Edit", onPress: () => setEditing(r) },
          { label: "Remove", destructive: true, onPress: () => confirm("Remove this homework?", "Guardians won't see it anymore.", "Remove", () => remove.run({ id: r.id })) },
        ]
      : undefined;
  return (
    <>
      <ListPage
        q={q}
        title="Homework"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <IconButton icon="edit" label="Class diary" onPress={() => go("/app/homework/diary")} />
            <ExportButton action="homework.exportHomework" input={undefined} filename="homework" />
          </View>
        )}
        rows={(x) => x.rows.filter((r) => (upcoming ? r.dueOn >= today : r.dueOn < today))}
        keyOf={(r) => r.id}
        search={(r) => `${r.title} ${r.section} ${r.subject}`}
        searchPlaceholder="Search homework"
        header={(x) => (
          <>
            <Button label="Post homework" icon="plus" onPress={() => setEditing("new")} disabled={!x.sections.length} block />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <ToggleChip label="Due soon" on={upcoming} onPress={() => setUpcoming(true)} />
              <ToggleChip label="Past" on={!upcoming} onPress={() => setUpcoming(false)} />
            </View>
          </>
        )}
        empty={<Empty module="homework" title={upcoming ? "Nothing due" : "No past homework"} body={d?.sections.length ? "Post homework and guardians get an email." : "You aren't assigned to teach any section yet."} />}
        render={(r, last) => (
          <Row
            title={r.title}
            subtitle={`${r.section} · ${r.subject}`}
            meta={`${r.readCount} of ${r.guardianCount} guardians read${r.attachments.length ? ` · ${r.attachments.length} file${r.attachments.length > 1 ? "s" : ""}` : ""}`}
            trailing={<Pill tone={r.dueOn === today ? "warning" : r.dueOn < today ? "neutral" : "brand"} label={formatBs(r.dueOn, "short")} />}
            onPress={() => go(`/app/homework/${r.id}`)}
            actions={actions(r)}
            last={last}
          />
        )}
      />
      {d && editing && <HomeworkSheet row={editing === "new" ? null : editing} sections={d.sections} subjectsBySection={d.subjectsBySection} onClose={() => setEditing(null)} />}
    </>
  );
}

