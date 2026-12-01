import { useState } from "react";
import { Share, View } from "react-native";
import { INTAKE_LABEL, STAGE_LABEL, STAGES } from "@campus/core/admissions";
import { formatBs } from "@campus/core/bs";
import { API_URL } from "~/lib/auth";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Banner, Button, DateField, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, TextField, ToggleChip, useForm, useSheet } from "~/ui";

const STATE_LABEL = { open: "Open", upcoming: "Upcoming", closed: "Closed" } as const;
const STATE_PILL = { open: "live", upcoming: "pending", closed: "waiting" } as const;
type State = keyof typeof STATE_LABEL;

export default function Admissions() {
  const q = useLoad("admissions.cycles");
  const [filter, setFilter] = useState<State | "all">("all");
  const create = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Admissions"
        headerRight={() => <IconButton icon="plus" label="New cycle" onPress={() => create.show()} />}
        rows={(d) => d.cycles.filter((c) => filter === "all" || c.state === filter)}
        keyOf={(c) => c.id}
        header={(d) => (
          <>
            <Banner tone="info" action={<Button label="Share form" size="sm" variant="secondary" icon="link" onPress={() => Share.share({ message: `Apply online at ${API_URL}/apply/${d.slug}` })} />}>
              {`Parents apply at /apply/${d.slug}. Only open cycles appear on the form.`}
            </Banner>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(["all", "open", "upcoming", "closed"] as const).map((s) => <ToggleChip key={s} label={s === "all" ? "All" : STATE_LABEL[s]} count={s === "all" ? d.cycles.length : d.cycles.filter((c) => c.state === s).length} on={filter === s} onPress={() => setFilter(s)} />)}
            </View>
          </>
        )}
        empty={<Empty module="academics" title="No admission cycles" body="Open a cycle for the main intake or the +2 intake. Parents apply online and applications land in the pipeline." action={<Button label="New cycle" icon="plus" onPress={() => create.show()} />} />}
        render={(c, last) => {
          const parts = STAGES.filter((s) => s !== "admitted" && c.stages[s]).map((s) => `${c.stages[s]} ${STAGE_LABEL[s].toLowerCase()}`);
          return (
            <Row
              title={c.name}
              subtitle={`${INTAKE_LABEL[c.intake]} · ${formatBs(c.opensOn, "short")} to ${formatBs(c.closesOn, "short")}`}
              meta={`${parts.join(" · ") || "No applications"} · ${c.stages.admitted ?? 0}${c.seats ? `/${c.seats}` : ""} admitted`}
              trailing={<Pill status={STATE_PILL[c.state]} label={STATE_LABEL[c.state]} />}
              onPress={() => go(`/app/admissions/${c.id}`)}
              last={last}
            />
          );
        }}
      />
      {create.open && <CreateCycle onClose={create.close} />}
    </>
  );
}

function CreateCycle({ onClose }: { onClose: () => void }) {
  const f = useForm({ intake: "main" as "main" | "plus_two", name: "", opensOn: "", closesOn: "", seats: "", scholarshipSeats: "" });
  return (
    <FormSheet open onClose={onClose} title="New admission cycle" submitLabel="Create cycle" success="Cycle created" action="admissions.createCycle" input={() => f.values} onDone={(r) => go(`/app/admissions/${r.id}`)}>
      {(errors) => (
        <>
          <Select label="Intake" value={f.values.intake} options={[{ value: "main", label: "Main intake" }, { value: "plus_two", label: "+2 intake" }]} onChange={(v) => f.set("intake", v as "main")} error={errors.intake} />
          <TextField label="Name" placeholder="Main intake 2083" {...f.text("name")} error={errors.name} required />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><DateField label="Opens on" value={f.values.opensOn} onChange={(v) => f.set("opensOn", v)} error={errors.opensOn} required /></View>
            <View style={{ flex: 1 }}><DateField label="Closes on" value={f.values.closesOn} onChange={(v) => f.set("closesOn", v)} error={errors.closesOn} required /></View>
          </View>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}><TextField label="Seats" placeholder="120" keyboardType="number-pad" {...f.text("seats")} error={errors.seats} /></View>
            <View style={{ flex: 1 }}><TextField label="Scholarship seats" placeholder="10" keyboardType="number-pad" {...f.text("scholarshipSeats")} error={errors.scholarshipSeats} /></View>
          </View>
        </>
      )}
    </FormSheet>
  );
}
