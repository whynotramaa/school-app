import { View } from "react-native";
import { formatTime } from "@campus/core/time";
import { useLoad } from "~/lib/query";
import { Card, Empty, OsmMap, Page, Pill, Section, Text } from "~/ui";

export default function MyBus() {
  const q = useLoad("my.bus", undefined, { refetchInterval: 15_000 });
  return (
    <Page q={q} title="My bus">
      {(d) =>
        !d?.legs.length ? (
          <Empty module="transport" title="You're not on a bus route" body="Ask the transport office to add your stop." />
        ) : (
          d.legs.map((l) => (
            <Section key={l.kind} title={l.kind === "pickup" ? "Morning pickup" : "Afternoon drop"} description={l.route}>
              <Card>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text v="label3" color="textTertiary">Your stop</Text>
                    <Text v="title3">{l.stop.name}{l.stop.at ? ` · ${formatTime(l.stop.at)}` : ""}</Text>
                  </View>
                  <Pill status={l.lateMinutes > 0 && l.status === "on-route" ? "delayed" : l.status} label={l.lateMinutes > 0 && l.status === "on-route" ? `${l.lateMinutes} min late` : undefined} style={{ alignSelf: "flex-start" }} />
                </View>
                <OsmMap stops={l.stops.map((s) => ({ ...s, mine: s.id === l.stop.id }))} buses={l.bus ? [{ id: l.kind, label: "Bus", lat: l.bus.lat, lng: l.bus.lng }] : []} height={260} />
                {l.bus && <Text v="body3" color="textTertiary">Bus location updated {new Date(l.bus.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kathmandu" })}</Text>}
              </Card>
            </Section>
          ))
        )
      }
    </Page>
  );
}
