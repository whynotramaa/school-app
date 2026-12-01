import { Linking, View } from "react-native";
import { useAct, useLoad } from "~/lib/query";
import { VEHICLE_LABEL, VEHICLES } from "@campus/core/transport";
import { confirm, Empty, FormSheet, IconButton, ListPage, Row, Segmented, Text, TextField, useForm, useSheet } from "~/ui";

type Bus = NonNullable<ReturnType<typeof useLoad<"transport.buses">>["data"]>["rows"][number];

export default function Buses() {
  const q = useLoad("transport.buses");
  const edit = useSheet<Bus | "new">();
  const remove = useAct("transport.removeBus", { success: "Vehicle removed" });
  return (
    <>
      <ListPage
        q={q}
        title="Vehicles"
        headerRight={() => <IconButton icon="plus" label="Add vehicle" onPress={() => edit.show("new")} />}
        rows={(d) => d.rows}
        keyOf={(r) => r.id}
        search={(r) => `${r.number} ${r.plate ?? ""} ${r.driverName ?? ""}`}
        empty={<Empty module="transport" title="Add your first vehicle" body="Record the bus or van, its plate, seats, driver and helper. Then attach it to a route." />}
        render={(r, last) => (
          <Row
            title={`${VEHICLE_LABEL[r.vehicle]} ${r.number}`}
            subtitle={[r.plate, r.capacity ? `${r.capacity} seats` : null].filter(Boolean).join(" · ") || null}
            meta={[r.driverName && `Driver ${r.driverName}`, r.helperName && `Helper ${r.helperName}`].filter(Boolean).join(" · ") || null}
            icon="bus"
            trailing={r.driverPhone ? <IconButton icon="phone" label={`Call ${r.driverName ?? "driver"}`} onPress={() => Linking.openURL(`tel:${r.driverPhone}`)} /> : undefined}
            onPress={() => edit.show(r)}
            actions={[{ label: "Edit", onPress: () => edit.show(r) }, { label: "Remove", destructive: true, onPress: () => confirm(`Remove ${VEHICLE_LABEL[r.vehicle].toLowerCase()} ${r.number}?`, undefined, "Remove", () => remove.run({ id: r.id })) }]}
            last={last}
          />
        )}
      />
      {edit.value && <BusSheet bus={edit.value === "new" ? null : edit.value} onClose={edit.close} />}
    </>
  );
}

function BusSheet({ bus, onClose }: { bus: Bus | null; onClose: () => void }) {
  const f = useForm({ vehicle: bus?.vehicle ?? "bus", number: bus?.number ?? "", plate: bus?.plate ?? "", capacity: bus?.capacity ? String(bus.capacity) : "", driverName: bus?.driverName ?? "", driverPhone: bus?.driverPhone ?? "", helperName: bus?.helperName ?? "" });
  return (
    <FormSheet open onClose={onClose} title={bus ? `Edit ${VEHICLE_LABEL[bus.vehicle].toLowerCase()} ${bus.number}` : "Add vehicle"} submitLabel={bus ? "Save" : "Add vehicle"} success="Vehicle saved" action="transport.saveBus" input={() => ({ id: bus?.id ?? "", ...f.values })}>
      {(errors) => (
        <>
          <View style={{ gap: 8 }}>
            <Text v="label2" color="textSecondary">Type</Text>
            <Segmented value={f.values.vehicle} onChange={(v) => f.set("vehicle", v)} label="Vehicle type" options={VEHICLES.map((v) => ({ value: v, label: VEHICLE_LABEL[v] }))} />
          </View>
          <TextField label="Vehicle number" placeholder={f.values.vehicle === "van" ? "Van 1" : "Bus 1"} {...f.text("number")} error={errors.number} required />
          <TextField label="Number plate" placeholder="Ba 1 Kha 1234" {...f.text("plate")} error={errors.plate} />
          <TextField label="Seats" placeholder="40" keyboardType="number-pad" {...f.text("capacity")} error={errors.capacity} />
          <TextField label="Driver" placeholder="Ram Bahadur Thapa" {...f.text("driverName")} error={errors.driverName} />
          <TextField label="Driver mobile" icon="phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...f.text("driverPhone")} error={errors.driverPhone} />
          <TextField label="Helper" placeholder="Sita Gurung" {...f.text("helperName")} error={errors.helperName} />
        </>
      )}
    </FormSheet>
  );
}
