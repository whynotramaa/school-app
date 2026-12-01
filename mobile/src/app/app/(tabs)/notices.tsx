import { useState } from "react";
import { ScrollView, View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { ComposeNotice, EmergencyNotice } from "~/features/notices/compose";
import { useExport } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Card, CircleButton, Empty, Icon, ListPage, PageTitle, Pill, Press, ProgressBar, surface, Text, themed, ToggleChip, useSheet } from "~/ui";

type Filter = "all" | "emergency" | "ack";

function Shortcut({ icon, label, href, onPress }: { icon: string; label: string; href?: string; onPress?: () => void }) {
  const s = useStyles();
  return (
    <Press onPress={onPress ?? (() => go(href!))} style={s.shortcut} accessibilityLabel={label}>
      <Icon name={icon} size={22} color="textPrimary" />
      <Text v="label1" numberOfLines={1} style={{ flex: 1 }}>{label}</Text>
    </Press>
  );
}

export default function Notices() {
  const s = useStyles();
  const q = useLoad("notices.list");
  const [filter, setFilter] = useState<Filter>("all");
  const compose = useSheet();
  const alert = useSheet();
  const d = q.data;
  const exp = useExport("notices.exportNotices", "circulars");
  return (
    <>
      <ListPage
        q={q}
        tab
        top={
          <PageTitle
            title="Notices"
            right={
              <>
                {d?.canEmergency && <CircleButton icon="alert" label="Emergency broadcast" color="error" onPress={() => alert.show()} />}
                {d?.canPublish && <CircleButton icon="plus" label="New notice" onPress={() => compose.show()} />}
              </>
            }
          />
        }
        cards
        rows={(x) => x.rows.filter((r) => (filter === "emergency" ? r.emergency : filter === "ack" ? r.needsAck : true))}
        keyOf={(r) => r.id}
        search={(r) => `${r.title} ${r.label}`}
        searchPlaceholder="Search notices"
        header={(x) => (
          <>
            {x.canPublish && (
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Shortcut icon="check-circle" label="Consent slips" href="/app/notices/consent" />
                <Shortcut icon="image" label="Gallery" href="/app/notices/gallery" />
                <Shortcut icon="download" label="Export" onPress={() => !exp.pending && exp.run(undefined)} />
              </View>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
              <ToggleChip label="All" on={filter === "all"} onPress={() => setFilter("all")} />
              <ToggleChip label="Emergency" on={filter === "emergency"} onPress={() => setFilter("emergency")} />
              <ToggleChip label="Needs acknowledgement" on={filter === "ack"} onPress={() => setFilter("ack")} />
            </ScrollView>
          </>
        )}
        empty={<Empty module="notices" title="No notices yet" body={d?.canPublish ? "Publish a notice to reach the whole school or a single section." : "Notices from your school appear here."} />}
        render={(r) => (
          <Press onPress={() => go(`/app/notices/${r.id}`)} accessibilityLabel={`${r.title}, ${r.label}`}>
            <Card>
              {r.emergency ? <View style={s.bar} /> : null}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Pill tone="neutral" label={formatBs(r.publishedAt.slice(0, 10), "short")} />
                <Text v="label3" color="textTertiary" numberOfLines={1} style={{ flex: 1 }}>{r.label}</Text>
                {r.scheduled ? <Pill status="waiting" label="Scheduled" /> : r.emergency ? <Pill status="overdue" label="Emergency" /> : null}
              </View>
              <Text v="title3">{r.title}</Text>
              {d?.canPublish && !r.scheduled ? (
                <ProgressBar value={r.opened} max={r.total} label={`${r.opened} of ${r.total} opened`} caption={`${r.opened} of ${r.total} opened`} />
              ) : null}
            </Card>
          </Press>
        )}
      />
      {d?.options && <ComposeNotice open={compose.open} onClose={compose.close} options={d.options} />}
      {d?.options && <EmergencyNotice open={alert.open} onClose={alert.close} options={d.options} />}
    </>
  );
}

const useStyles = themed((c) => ({
  shortcut: { ...surface(c, 20), flex: 1, flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 64 },
  bar: { position: "absolute", left: 0, top: 20, bottom: 20, width: 3, borderRadius: 2, backgroundColor: c.error },
}));
