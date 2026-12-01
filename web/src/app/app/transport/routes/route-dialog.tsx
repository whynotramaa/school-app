"use client";

import { Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { saveRoute } from "../actions";

export type RouteValues = { id: string; name: string; busId: string | null; monthlyFee: number };

type Props = {
  editing: RouteValues | "new" | null;
  onClose: () => void;
  buses: { value: string; label: string }[];
  onSaved: (id: string) => void;
};

export function RouteDialog({ editing, onClose, buses, onSaved }: Props) {
  const current = editing && editing !== "new" ? editing : null;
  return (
    <FormDialog
      key={current?.id ?? "new"}
      open={editing !== null}
      onOpenChange={(open) => !open && onClose()}
      title={current ? "Edit route" : "Add route"}
      submitLabel={current ? "Save route" : "Add route"}
      success="Route saved"
      action={saveRoute}
      onDone={(r) => onSaved(r.id)}
    >
      {(errors) => (
        <>
          {current && <input type="hidden" name="id" value={current.id} />}
          <TextField name="name" label="Route name" placeholder="Baneshwor to Budhanilkantha" defaultValue={current?.name} error={errors.name} required autoFocus />
          <Select name="busId" label="Bus" placeholder="No bus yet" defaultValue={current?.busId ?? ""} options={buses} error={errors.busId} />
          <TextField name="monthlyFee" type="number" min={0} step="0.01" label="Monthly fee (NPR)" placeholder="2500" defaultValue={current ? current.monthlyFee / 100 : ""} hint="Billed with school fees to students on this route." error={errors.monthlyFee} required />
        </>
      )}
    </FormDialog>
  );
}
