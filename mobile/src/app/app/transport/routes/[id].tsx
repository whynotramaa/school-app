import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { formatPaisa } from "@campus/core/money";
import { formatTime } from "@campus/core/time";
import { RouteSheet } from "~/features/transport/route-sheet";
import { useAct, useLoad } from "~/lib/query";
import { Button, confirm, Empty, FormSheet, Group, IconButton, OsmMap, Page, Row, Section, Text, TextField, TimeField, toast, useForm, useSheet } from "~/ui";

type Stop = NonNullable<ReturnType<typeof useLoad<"transport.route">>["data"]>["stops"][number];
type Draft = Partial<Stop> & { lat?: number; lng?: number };

export default function RouteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("transport.route", { id });
  const editRoute = useSheet();
  const stop = useSheet<Draft>();
  const move = useAct("transport.moveStop", { quiet: true });
  const remove = useAct("transport.removeStop", { success: "Stop removed" });
  return (
    <Page q={q} title="Route">
      {({ route, buses, stops }) => {
        const bus = buses.find((b) => b.value === route.busId)?.label;
        return (
          <>
            <View style={{ gap: 8 }}>
              <Text v="headline3" accessibilityRole="header">{route.name}</Text>
              <Text v="body2" color="textSecondary">{bus ? `Bus ${bus}` : "No bus yet"} · {formatPaisa(route.monthlyFee)} a month</Text>
            </View>
            <Button label="Edit route" variant="secondary" icon="edit" onPress={() => editRoute.show()} block />
            <Section title="Stops" description="Tap the map to drop a new stop there.">
              <OsmMap stops={stops} draft={stop.value?.lat !== undefined && stop.value.lng !== undefined ? { lat: stop.value.lat, lng: stop.value.lng } : null} onPick={(p) => stop.show({ lat: p.lat, lng: p.lng })} height={300} />
              {stops.length === 0 ? (
                <Empty module="transport" title="No stops yet" body="Add the first stop. Stops run in the order listed." />
              ) : (
                <Group>
                  {stops.map((s, i) => (
                    <Row
                      key={s.id}
                      title={`${i + 1}. ${s.name}`}
                      subtitle={`${s.pickupAt ? `Pickup ${formatTime(s.pickupAt)}` : "No pickup time"} · ${s.dropAt ? `Drop ${formatTime(s.dropAt)}` : "No drop time"}`}
                      trailing={
                        <View style={{ flexDirection: "row" }}>
                          <IconButton icon="chevron-up" label={`Move ${s.name} up`} disabled={i === 0 || move.pending} onPress={() => move.run({ id: s.id, direction: "up" })} />
                          <IconButton icon="chevron-down" label={`Move ${s.name} down`} disabled={i === stops.length - 1 || move.pending} onPress={() => move.run({ id: s.id, direction: "down" })} />
                        </View>
                      }
                      onPress={() => stop.show(s)}
                      actions={[{ label: "Edit", onPress: () => stop.show(s) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${s.name}?`, undefined, "Remove", () => remove.run({ id: s.id })) }]}
                      chevron={false}
                      last={i === stops.length - 1}
                    />
                  ))}
                </Group>
              )}
              <Button label="Add stop" icon="plus" onPress={() => stop.show({})} block />
            </Section>
            {editRoute.open && <RouteSheet route={route} buses={buses} onClose={editRoute.close} />}
            {stop.value && <StopSheet key={stop.value.id ?? `${stop.value.lat}${stop.value.lng}`} routeId={route.id} draft={stop.value} onClose={stop.close} />}
          </>
        );
      }}
    </Page>
  );
}

function StopSheet({ routeId, draft, onClose }: { routeId: string; draft: Draft; onClose: () => void }) {
  const f = useForm({ name: draft.name ?? "", lat: draft.lat !== undefined ? String(draft.lat) : "", lng: draft.lng !== undefined ? String(draft.lng) : "", pickupAt: draft.pickupAt ?? "", dropAt: draft.dropAt ?? "" });
  const [locating, setLocating] = useState(false);
  const here = async () => {
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return toast.error("Allow location access to use where you're standing.");
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      f.setValues((v) => ({ ...v, lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) }));
    } catch {
      toast.error("Couldn't get your location. Turn on location services and try again.");
    } finally {
      setLocating(false);
    }
  };
  return (
    <FormSheet open onClose={onClose} title={draft.id ? "Edit stop" : "Add stop"} submitLabel={draft.id ? "Save stop" : "Add stop"} success="Stop saved" action="transport.saveStop" input={() => ({ id: draft.id ?? "", routeId, ...f.values })}>
      {(errors) => (
        <>
          <TextField label="Stop name" placeholder="Baneshwor Chowk" {...f.text("name")} error={errors.name} required />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Latitude" placeholder="27.6915" keyboardType="decimal-pad" {...f.text("lat")} error={errors.lat} required /></View>
            <View style={{ flex: 1 }}><TextField label="Longitude" placeholder="85.3420" keyboardType="decimal-pad" {...f.text("lng")} error={errors.lng} required /></View>
          </View>
          <Button label="Use where I'm standing" variant="ghost" icon="pin" loading={locating} onPress={here} />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TimeField label="Pickup time" value={f.values.pickupAt} onChange={(v) => f.set("pickupAt", v)} error={errors.pickupAt} /></View>
            <View style={{ flex: 1 }}><TimeField label="Drop time" value={f.values.dropAt} onChange={(v) => f.set("dropAt", v)} error={errors.dropAt} /></View>
          </View>
        </>
      )}
    </FormSheet>
  );
}
