"use client";

import { useCallback, useState } from "react";
import { Button, DataTable, EmptyState, Select, TextField } from "@/campus";
import { VEHICLE_LABEL, VEHICLES } from "@campus/core/transport";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { removeBus, saveBus } from "../actions";

type Row = { id: string; number: string; vehicle: "bus" | "van"; plate: string | null; capacity: number | null; driverName: string | null; driverPhone: string | null; helperName: string | null };

export function BusesClient({ rows }: { rows: Row[] }) {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const openNew = useCallback(() => setEditing("new"), []);
  useNewShortcut(openNew);
  const current = editing && editing !== "new" ? editing : null;

  const dialog = (
    <FormDialog
      key={current?.id ?? "new"}
      open={editing !== null}
      onOpenChange={(open) => !open && setEditing(null)}
      title={current ? `Edit bus ${current.number}` : "Add bus"}
      submitLabel={current ? "Save bus" : "Add bus"}
      success="Bus saved"
      action={saveBus}
    >
      {(errors) => (
        <>
          {current && <input type="hidden" name="id" value={current.id} />}
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField name="number" label="Vehicle number" placeholder="Bus 1" defaultValue={current?.number} error={errors.number} required autoFocus />
            <Select name="vehicle" label="Type" defaultValue={current?.vehicle ?? "bus"} options={VEHICLES.map((v) => ({ value: v, label: VEHICLE_LABEL[v] }))} error={errors.vehicle} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField name="plate" label="Number plate" placeholder="Ba 1 Kha 1234" defaultValue={current?.plate ?? ""} error={errors.plate} />
            <TextField name="capacity" type="number" min={1} label="Seats" placeholder="40" defaultValue={current?.capacity ?? ""} error={errors.capacity} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField name="driverName" label="Driver" placeholder="Ram Bahadur Thapa" defaultValue={current?.driverName ?? ""} error={errors.driverName} />
            <TextField name="driverPhone" type="tel" icon="phone" label="Driver mobile" placeholder="98XXXXXXXX" defaultValue={current?.driverPhone ?? ""} error={errors.driverPhone} />
          </div>
          <TextField name="helperName" label="Helper" placeholder="Sita Gurung" defaultValue={current?.helperName ?? ""} error={errors.helperName} />
        </>
      )}
    </FormDialog>
  );

  if (!rows.length) {
    return (
      <div className="cp-card">
        <EmptyState module="transport" title="Add your first bus" body="Record the plate, seats, driver and helper. Then attach the bus to a route." action={<Button icon="plus" onClick={openNew}>Add bus</Button>} />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button icon="plus" onClick={openNew}>Add bus</Button>
      </div>
      <DataTable
        rows={rows}
        pageSize={25}
        onRowClick={(r: Row) => setEditing(r)}
        columns={[
          { key: "number", label: "Bus", sortable: true, render: (r: Row) => <span><span className="label1 block">{r.number}</span><span className="body3 text-ink-2">{[VEHICLE_LABEL[r.vehicle], r.plate].filter(Boolean).join(" · ")}</span></span> },
          { key: "capacity", label: "Seats", render: (r: Row) => <span className="cp-num">{r.capacity ?? "—"}</span> },
          { key: "driverName", label: "Driver", render: (r: Row) => <span><span className="block">{r.driverName ?? "—"}</span><span className="body3 cp-num text-ink-2">{r.driverPhone ?? ""}</span></span> },
          { key: "helperName", label: "Helper", render: (r: Row) => r.helperName ?? "—" },
          { key: "actions", label: "", align: "right", width: 56, render: (r: Row) => <RowMenu label={`bus ${r.number}`} onEdit={() => setEditing(r)} remove={{ action: removeBus, id: r.id, what: "Bus" }} /> },
        ]}
      />
      {dialog}
    </div>
  );
}
