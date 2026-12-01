import { useState } from "react";
import { View } from "react-native";
import { ExportButton } from "~/lib/export";
import { useLoad } from "~/lib/query";
import { Button, Empty, FormSheet, ListPage, Row, Select, useForm, useSheet, type Option } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"transport.assignments">>["data"]>;
type Assignment = Data["rows"][number];

export default function Assignments() {
  const q = useLoad("transport.assignments");
  const [routeId, setRouteId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const edit = useSheet<Assignment>();
  const bulk = useSheet();
  const d = q.data;
  return (
    <>
      <ListPage
        q={q}
        title="Student stops"
        headerRight={() => <ExportButton action="transport.exportAssignments" input={undefined} filename="transport-assignments" />}
        rows={(x) => (x.stops.length ? x.rows.filter((r) => (!sectionId || r.sectionId === sectionId) && (!routeId || r.pickupRouteId === routeId || r.dropRouteId === routeId)) : [])}
        keyOf={(r) => r.studentId}
        search={(r) => `${r.name} ${r.admissionNo}`}
        searchPlaceholder="Search students"
        header={(x) =>
          x.stops.length ? (
            <>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}><Select label="Route" value={routeId} options={[{ value: "", label: "All routes" }, ...x.routes]} onChange={setRouteId} /></View>
                <View style={{ flex: 1 }}><Select label="Class" value={sectionId} options={[{ value: "", label: "All classes" }, ...x.sections]} onChange={setSectionId} searchable /></View>
              </View>
              <Button label="Assign a whole class" variant="secondary" icon="users" onPress={() => bulk.show()} block />
            </>
          ) : null
        }
        empty={d?.stops.length ? <Empty module="transport" title="No students match" body="Change the route or class filter." /> : <Empty module="transport" title="Add stops before assigning students" body="Create a route and its stops first. Then each student gets a pickup stop and a drop stop." />}
        render={(r, last) => (
          <Row
            title={r.name}
            subtitle={`Pickup ${r.pickup ? `${r.pickup}, ${r.pickupRoute}` : "not set"}`}
            meta={`Drop ${r.drop ? `${r.drop}, ${r.dropRoute}` : "not set"} · ${r.section}`}
            onPress={() => edit.show(r)}
            last={last}
          />
        )}
      />
      {d && edit.value && <StopsSheet r={edit.value} stops={d.stops} onClose={edit.close} />}
      {d && bulk.open && <ClassSheet d={d} onClose={bulk.close} />}
    </>
  );
}

function StopsSheet({ r, stops, onClose }: { r: Assignment; stops: Option[]; onClose: () => void }) {
  const f = useForm({ pickupStopId: r.pickupStopId ?? "", dropStopId: r.dropStopId ?? "" });
  return (
    <FormSheet open onClose={onClose} title={`Stops for ${r.name}`} submitLabel="Save stops" success="Stops saved" action="transport.assignStudent" input={() => ({ studentId: r.studentId, ...f.values })}>
      {(errors) => (
        <>
          <Select label="Pickup stop" value={f.values.pickupStopId} options={[{ value: "", label: "No pickup" }, ...stops]} onChange={(v) => f.set("pickupStopId", v)} error={errors.pickupStopId} searchable />
          <Select label="Drop stop" value={f.values.dropStopId} options={[{ value: "", label: "No drop" }, ...stops]} onChange={(v) => f.set("dropStopId", v)} error={errors.dropStopId} searchable />
        </>
      )}
    </FormSheet>
  );
}

function ClassSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const f = useForm({ sectionId: "", pickupStopId: "", dropStopId: "" });
  return (
    <FormSheet open onClose={onClose} title="Assign a class" description="Applies to every active student in the class. A stop left empty keeps each student's current stop." submitLabel="Assign class" success="Class assigned" action="transport.assignSection" input={() => f.values}>
      {(errors) => (
        <>
          <Select label="Class" placeholder="Choose a class" value={f.values.sectionId} options={d.sections} onChange={(v) => f.set("sectionId", v)} error={errors.sectionId} required searchable />
          <Select label="Pickup stop" value={f.values.pickupStopId} options={[{ value: "", label: "Leave unchanged" }, ...d.stops]} onChange={(v) => f.set("pickupStopId", v)} error={errors.pickupStopId} searchable />
          <Select label="Drop stop" value={f.values.dropStopId} options={[{ value: "", label: "Leave unchanged" }, ...d.stops]} onChange={(v) => f.set("dropStopId", v)} error={errors.dropStopId} searchable />
        </>
      )}
    </FormSheet>
  );
}
