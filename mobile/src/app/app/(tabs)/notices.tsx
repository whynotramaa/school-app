import { useState } from "react";
import { View } from "react-native";
import { dayName } from "~/features/day/clock";
import { ComposeNotice, EmergencyNotice } from "~/features/notices/compose";
import { useExport } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import type { Output } from "~/lib/rpc";
import { CircleButton, Empty, LinkGrid, ListPage, PageTitle, Pill, Press, Segmented, Text, themed, useSheet } from "~/ui";

type Filter = "all" | "emergency" | "ack";
type Notice = Output<"notices.list">["rows"][number];

function NoticeRow({ r, publisher, last }: { r: Notice; publisher: boolean; last: boolean }) {
  const s = useStyles();
  const sent = r.publishedAt.slice(0, 10);
  const about = [`For ${r.label}`, r.scheduled ? null : dayName(sent), publisher && !r.scheduled ? `${r.opened} of ${r.total} read` : null].filter(Boolean).join(" · ");
  return (
    <Press onPress={() => go(`/app/notices/${r.id}`)} scaleTo={0.985} accessibilityLabel={`${r.emergency ? "Emergency. " : ""}${r.title}, ${about}`} style={[s.notice, !last && s.ruled]}>
      {r.scheduled || r.emergency || r.needsAck ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {r.emergency ? <Pill status="overdue" label="Emergency" /> : null}
          {r.needsAck ? <Pill tone="brand" label="Please confirm" /> : null}
          {r.scheduled ? <Pill tone="neutral" label={`Goes out ${dayName(sent)}`} /> : null}
        </View>
      ) : null}
      <View style={{ gap: 4 }}>
        <Text v="title2" numberOfLines={3}>{r.title}</Text>
        <Text v="body3" color="textSecondary" num numberOfLines={1}>{about}</Text>
      </View>
    </Press>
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
                {d?.canPublish && <CircleButton icon="download" label="Export notices" onPress={() => !exp.pending && exp.run(undefined)} />}
                {d?.canEmergency && <CircleButton icon="alert" label="Emergency broadcast" color="error" onPress={() => alert.show()} />}
                {d?.canPublish && <CircleButton icon="plus" label="New notice" onPress={() => compose.show()} />}
              </>
            }
          />
        }
        rows={pick}
        keyOf={(r) => r.id}
        search={(r) => `${r.title} ${r.label}`}
        searchPlaceholder="Search notices"
        header={(x) => (
          <>
            {x.canPublish && (
              <LinkGrid
                items={[
                  { icon: "tick", label: "Consent slips", onPress: () => go("/app/notices/consent") },
                  { icon: "gallery", label: "Gallery", onPress: () => go("/app/notices/gallery") },
                ]}
              />
            )}
            {x.rows.some((r) => r.emergency || r.needsAck) && (
              <Segmented value={filter} onChange={setFilter} label="Show" options={[{ value: "all", label: "All" }, { value: "ack", label: "To confirm" }, { value: "emergency", label: "Emergency" }]} />
            )}
          </>
        )}
        empty={<Empty module="notices" title="No notices yet" body={d?.canPublish ? "Publish a notice to reach the whole school or a single section." : "Notices from your school appear here."} />}
        render={(r, last) => <NoticeRow r={r} publisher={publisher} last={last} />}
      />
      {d?.options && <ComposeNotice open={compose.open} onClose={compose.close} options={d.options} />}
      {d?.options && <EmergencyNotice open={alert.open} onClose={alert.close} options={d.options} />}
    </>
  );
}

const useStyles = themed((c) => ({
  notice: { padding: 20, gap: 12 },
  ruled: { borderBottomWidth: 1, borderBottomColor: c.borderSubtle },
}));
