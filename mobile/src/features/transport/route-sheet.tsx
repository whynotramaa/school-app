import { FormSheet, Select, TextField, useForm, type Option } from "~/ui";

type Route = { id: string; name: string; busId: string | null; monthlyFee: number };

export function RouteSheet({ route, buses, onClose, onSaved }: { route: Route | null; buses: Option[]; onClose: () => void; onSaved?: (id: string) => void }) {
  const f = useForm({ name: route?.name ?? "", busId: route?.busId ?? "", monthlyFee: route ? String(route.monthlyFee / 100) : "" });
  return (
    <FormSheet open onClose={onClose} title={route ? `Edit ${route.name}` : "Add route"} submitLabel={route ? "Save route" : "Add route"} success="Route saved" action="transport.saveRoute" input={() => ({ id: route?.id ?? "", ...f.values })} onDone={(r) => onSaved?.(r.id)}>
      {(errors) => (
        <>
          <TextField label="Route name" placeholder="Baneshwor to Budhanilkantha" {...f.text("name")} error={errors.name} required />
          <Select label="Bus" value={f.values.busId} options={[{ value: "", label: "No bus yet" }, ...buses]} onChange={(v) => f.set("busId", v)} error={errors.busId} />
          <TextField label="Monthly fee (NPR)" placeholder="2500" keyboardType="decimal-pad" hint="Billed with school fees to students on this route." {...f.text("monthlyFee")} error={errors.monthlyFee} required />
        </>
      )}
    </FormSheet>
  );
}
