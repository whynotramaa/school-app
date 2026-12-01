import { useState } from "react";
import { ScrollView, View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { ComposeNotice, EmergencyNotice } from "~/features/notices/compose";
import { useExport } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import type { Output } from "~/lib/rpc";
import { serif } from "~/ui/theme";
import { Art, Card, CircleButton, DateStamp, Empty, FactRow, Halftone, ListPage, noticeArt, PageTitle, Pill, Press, ProgressBar, surface, Text, themed, ToggleChip, useColors, useSheet, useWiggle } from "~/ui";

type Filter = "all" | "emergency" | "ack";
type Notice = Output<"notices.list">["rows"][number];

const DAY = 86_400_000;

function Shortcut({ icon, label, href, onPress }: { icon: string; label: string; href?: string; onPress?: () => void }) {
  const s = useStyles();
  const w = useWiggle();
  return (
    <Press onPress={onPress ?? (() => go(href!))} onPressIn={w.onPressIn} onPressOut={w.onPressOut} style={s.shortcut} accessibilityLabel={label}>
      <Art name={icon} size={32} wiggle={w.value} />
      <Text v="label1" numberOfLines={1}>{label}</Text>
    </Press>
  );
}

function Tags({ r }: { r: Notice }) {
  if (!r.scheduled && !r.emergency && !r.needsAck) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {r.scheduled ? <Pill status="waiting" label="Scheduled" /> : null}
      {r.emergency ? <Pill status="overdue" label="Emergency" /> : null}
      {r.needsAck ? <Pill tone="brand" label="Needs acknowledgement" /> : null}
    </View>
  );
}

function Featured({ r, publisher }: { r: Notice; publisher: boolean }) {
  const c = useColors();
  const fresh = Date.now() - new Date(r.publishedAt).getTime() < 3 * DAY;
  return (
    <Card style={{ overflow: "hidden", gap: 20 }}>
      <Halftone color={r.emergency ? c.error : c.moduleNotices} width={220} height={170} opacity={0.35} />
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <View style={{ gap: 4, flex: 1 }}>
          <Text v="label3" color="textTertiary">Latest · {formatBs(r.publishedAt.slice(0, 10))}</Text>
          {fresh && !r.emergency ? <Pill status="new" style={{ alignSelf: "flex-start" }} /> : null}
        </View>
        <Art name={noticeArt(r.title, r.emergency)} size={72} pop />
      </View>
      <View style={{ gap: 8 }}>
        <Text v="headline3" style={serif}>{r.title}</Text>
        <Text v="body3" color="textSecondary" numberOfLines={1}>For {r.label}</Text>
      </View>
      <Tags r={r} />
      {publisher && !r.scheduled ? <ProgressBar value={r.opened} max={r.total} label={`${r.opened} of ${r.total} opened`} caption={`${r.opened} of ${r.total} opened`} /> : null}
    </Card>
  );
}

function Item({ r, publisher }: { r: Notice; publisher: boolean }) {
  const c = useColors();
  return (
    <Card style={r.emergency ? { overflow: "hidden" } : undefined}>
      {r.emergency ? <Halftone color={c.error} width={160} height={110} opacity={0.3} /> : null}
      <View style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
        <DateStamp iso={r.publishedAt} tone={r.emergency ? "error" : "neutral"} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text v="label3" color="textTertiary" numberOfLines={1}>{r.label}</Text>
          <Text v="title3" numberOfLines={3}>{r.title}</Text>
        </View>
        <Art name={noticeArt(r.title, r.emergency)} size={40} />
      </View>
      <Tags r={r} />
      {publisher && !r.scheduled ? <ProgressBar value={r.opened} max={r.total} label={`${r.opened} of ${r.total} opened`} caption={`${r.opened} of ${r.total} opened`} /> : null}
    </Card>
  );
}

function Summary({ rows }: { rows: Notice[] }) {
  const c = useColors();
  const sent = rows.filter((r) => !r.scheduled);
  const reach = sent.reduce((a, r) => a + r.total, 0);
  const opened = sent.reduce((a, r) => a + r.opened, 0);
  return (
    <Card style={{ overflow: "hidden" }}>
      <Halftone color={c.moduleNotices} from="tl" width={150} height={100} opacity={0.25} />
      <FactRow
        items={[
          { art: "megaphone", label: "Published", value: sent.length },
          { art: "eye", label: "Opened", value: reach ? `${Math.round((opened / reach) * 100)}%` : "-" },
          { art: "clock", label: "Scheduled", value: rows.length - sent.length },
        ]}
      />
    </Card>
  );
}

export default function Notices() {
  const q = useLoad("notices.list");
  const [filter, setFilter] = useState<Filter>("all");
  const compose = useSheet();
  const alert = useSheet();
  const d = q.data;
  const exp = useExport("notices.exportNotices", "circulars");
  const pick = (x: NonNullable<typeof d>) => x.rows.filter((r) => (filter === "emergency" ? r.emergency : filter === "ack" ? r.needsAck : true));
  const lead = d ? pick(d)[0]?.id : undefined;
  const publisher = !!d?.canPublish;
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
        rows={pick}
        keyOf={(r) => r.id}
        search={(r) => `${r.title} ${r.label}`}
        searchPlaceholder="Search notices"
        header={(x) => (
          <>
            {x.canPublish && x.rows.length > 0 && <Summary rows={x.rows} />}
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
            {r.id === lead ? <Featured r={r} publisher={publisher} /> : <Item r={r} publisher={publisher} />}
          </Press>
        )}
      />
      {d?.options && <ComposeNotice open={compose.open} onClose={compose.close} options={d.options} />}
      {d?.options && <EmergencyNotice open={alert.open} onClose={alert.close} options={d.options} />}
    </>
  );
}

const useStyles = themed((c) => ({
  shortcut: { ...surface(c, 20), flex: 1, gap: 12, padding: 16, minHeight: 64 },
}));
