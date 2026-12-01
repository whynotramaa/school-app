import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { ExportButton } from "~/lib/export";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { DateField, Empty, ListPage, Pill, Row, Select, Stat, StatGrid, ToggleChip } from "~/ui";

export default function TripReports() {
  const [p, set] = useParams("from", "to", "route", "late");
  const q = useLoad("transport.trips", p);
  const d = q.data;
  return (
    <ListPage
      q={q}
      title="Trip history"
      headerRight={() => (d ? <ExportButton action="transport.exportTrips" input={{ from: d.filter.from, to: d.filter.to, routeId: d.filter.routeId || null, lateOnly: d.filter.lateOnly }} filename="trips" /> : null)}
      rows={(x) => x.rows}
      keyOf={(r) => r.id}
      header={(x) => (
        <>
          <StatGrid>
            <Stat label="Trips" value={x.rows.length} />
            <Stat label="Late trips" value={x.rows.filter((r) => r.late > 0).length} />
            <Stat label="Late minutes" value={x.rows.reduce((t, r) => t + r.late, 0)} />
          </StatGrid>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><DateField label="From" value={x.filter.from} onChange={(v) => set({ from: v })} /></View>
            <View style={{ flex: 1 }}><DateField label="To" value={x.filter.to} onChange={(v) => set({ to: v })} /></View>
          </View>
          <Select label="Route" value={x.filter.routeId} options={[{ value: "", label: "All routes" }, ...x.routes]} onChange={(v) => set({ route: v })} />
          <View style={{ flexDirection: "row" }}><ToggleChip label="Late trips only" on={x.filter.lateOnly} onPress={() => set({ late: x.filter.lateOnly ? "" : "1" })} /></View>
        </>
      )}
      empty={<Empty module="transport" title="No trips in this range" body="Trips appear here once a driver starts one. Widen the dates to see more." />}
      render={(r, last) => (
        <Row
          title={r.route}
          subtitle={`${formatBs(r.on, "short")} · ${r.kind === "pickup" ? "Pickup" : "Drop"}`}
          meta={`${r.started || "Not started"}${r.ended ? ` to ${r.ended}` : ""}${r.duration != null ? ` · ${r.duration} min` : ""}`}
          trailing={r.late > 0 ? <Pill status="delayed" label={`${r.late} min late`} /> : <Pill status="arrived" label="On time" />}
          last={last}
        />
      )}
    />
  );
}
