import { useEffect, useRef, useState } from "react";
import { ScrollView, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { ageLabel, clockTime, VEHICLE_LABEL, VEHICLE_PLURAL, VEHICLES, type Vehicle } from "@campus/core/transport";
import { VehicleScene } from "~/features/transport/scene";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Card, Divider, Empty, FactRow, Group, OsmMap, Page, Pill, Row, Section, SeeAll, Segmented, Text } from "~/ui";

const STATUS = { "not-started": "Not started", "on-route": "On the way", arrived: "Done" } as const;
const LINKS = [
  ["/app/transport/routes", "Routes and stops", "route"],
  ["/app/transport/buses", "Vehicles", "bus"],
  ["/app/transport/assignments", "Student stops", "users"],
  ["/app/transport/reports", "Trip history", "chart"],
] as const;
const GAP = 12;

export default function Transport() {
  const q = useLoad("transport.board", undefined, { refetchInterval: 10_000 });
  const fleet = useLoad("transport.buses");
  const { width } = useWindowDimensions();
  const page = width - 40;
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [kind, setKind] = useState<Vehicle>("bus");
  const [selected, setSelected] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  function choose(next: Vehicle) {
    setKind(next);
    setSelected(null);
    pager.current?.scrollTo({ x: VEHICLES.indexOf(next) * (page + GAP), animated: true });
  }

  function settle(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = VEHICLES[Math.round(e.nativeEvent.contentOffset.x / (page + GAP))] ?? "bus";
    if (next !== kind) {
      setKind(next);
      setSelected(null);
    }
  }

  return (
    <Page q={q} title="Transport">
      {({ initial: all }) => {
        const vehicles = fleet.data?.rows ?? [];
        const rows = all.filter((r) => (r.vehicle ?? "bus") === kind);
        const live = rows.filter((r) => r.status === "on-route" && r.last);
        const focus = rows.find((r) => r.key === selected) ?? live[0] ?? rows[0];
        const noun = VEHICLE_LABEL[kind].toLowerCase();
        return (
          <>
            <Segmented value={kind} onChange={choose} label="Vehicle type" options={VEHICLES.map((v) => ({ value: v, label: VEHICLE_PLURAL[v] }))} />
            <ScrollView
              ref={pager}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={page + GAP}
              decelerationRate="fast"
              disableIntervalMomentum
              onMomentumScrollEnd={settle}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: GAP }}
            >
              {VEHICLES.map((v) => {
                const own = vehicles.filter((b) => b.vehicle === v);
                const seats = own.reduce((n, b) => n + (b.capacity ?? 0), 0);
                const onRoad = all.filter((r) => (r.vehicle ?? "bus") === v && r.status === "on-route").length;
                const routes = new Set(all.filter((r) => r.vehicle === v).map((r) => r.routeId)).size;
                return (
                  <Card key={v} style={{ width: page, gap: 20 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text v="label2" color="textTertiary">Fleet</Text>
                        <Text v="title1">{VEHICLE_PLURAL[v]}</Text>
                      </View>
                      <Pill tone={onRoad ? "brand" : "neutral"} label={onRoad ? `${onRoad} on the road` : "All parked"} />
                    </View>
                    <VehicleScene kind={v} active={kind === v} width={page - 40} label={`${VEHICLE_LABEL[v]} illustration`} />
                    <Text v="label3" color="textTertiary" center>Tap the {VEHICLE_LABEL[v].toLowerCase()} to flash its lights</Text>
                    <Divider />
                    <FactRow items={[{ label: VEHICLE_PLURAL[v], value: own.length }, { label: "Seats", value: seats }, { label: "Routes", value: routes }]} />
                  </Card>
                );
              })}
            </ScrollView>
            {rows.length === 0 ? (
              <Empty card module="transport" title={`No ${noun} routes yet`} body={`Add a ${noun} under Vehicles, then attach it to a route. Its pickup and drop trips show up here every day.`} action={<SeeAll label={`Add a ${noun}`} icon="plus" onPress={() => go("/app/transport/buses")} />} />
            ) : (
              <>
                <Section title="Live map" description={live.length ? `${live.length} ${live.length === 1 ? noun : VEHICLE_PLURAL[kind].toLowerCase()} on the road. Positions refresh every 10 seconds.` : `No ${noun} is on the road. Locations show only while a trip is running.`}>
                  <OsmMap stops={focus.stops} buses={live.map((r) => ({ id: r.key, label: r.bus ?? VEHICLE_LABEL[kind], lat: r.last!.lat, lng: r.last!.lng }))} height={300} />
                  <Text v="label3" color="textTertiary">Stops shown for {focus.route}</Text>
                </Section>
                <Section title="Today">
                  <Group>
                    {rows.map((r, i) => (
                      <Row
                        key={r.key}
                        title={r.route}
                        subtitle={`${r.kind === "pickup" ? "Pickup" : "Drop"}${r.bus ? ` · ${VEHICLE_LABEL[kind]} ${r.bus}` : " · No vehicle yet"}${r.startedAt ? ` · started ${clockTime(r.startedAt)}` : ""}`}
                        meta={r.startedAt ? `${r.last ? `Seen ${ageLabel(r.last.at, now)}` : "No position yet"} · ${r.lateMinutes > 0 ? `${r.lateMinutes} min late` : "On time"}` : null}
                        trailing={<Pill status={r.status} label={STATUS[r.status]} />}
                        onPress={() => setSelected(r.key)}
                        chevron={false}
                        accessibilityLabel={`${r.route}, ${STATUS[r.status]}. Show on map`}
                        last={i === rows.length - 1}
                      />
                    ))}
                  </Group>
                </Section>
              </>
            )}
            <Section title="Manage">
              <Group>
                {LINKS.map(([href, label, icon], i) => <Row key={href} title={label} icon={icon} onPress={() => go(href)} last={i === LINKS.length - 1} />)}
              </Group>
            </Section>
          </>
        );
      }}
    </Page>
  );
}
