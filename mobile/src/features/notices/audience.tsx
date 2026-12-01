import { View } from "react-native";
import type { Output } from "~/lib/rpc";
import { Chips, Text, ToggleChip } from "~/ui";

export type Audience = { kind: "school" | "staff" } | { kind: "level" | "grade" | "section" | "route"; ids: string[] };
type Options = NonNullable<Output<"notices.list">["options"]>;

const KINDS = [
  { value: "school", label: "Whole school" },
  { value: "level", label: "Level" },
  { value: "grade", label: "Grade" },
  { value: "section", label: "Section" },
  { value: "route", label: "Bus route" },
  { value: "staff", label: "Staff" },
];

export function AudiencePicker({ value, onChange, options, withStaff = true, error }: { value: Audience; onChange: (a: Audience) => void; options: Options; withStaff?: boolean; error?: string }) {
  const picked = "ids" in value ? value.ids : [];
  const choices = value.kind in options ? options[value.kind as keyof Options] : null;
  return (
    <View style={{ gap: 12 }}>
      <Text v="label2" color="textSecondary">Send to</Text>
      <Chips value={value.kind} options={withStaff ? KINDS : KINDS.filter((k) => k.value !== "staff")} onChange={(k) => onChange(k === "school" || k === "staff" ? { kind: k } : { kind: k as "level", ids: [] })} />
      {choices && (choices.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {choices.map((c) => {
            const on = picked.includes(c.value);
            return <ToggleChip key={c.value} label={c.label} on={on} onPress={() => onChange({ kind: value.kind as "level", ids: on ? picked.filter((x) => x !== c.value) : [...picked, c.value] })} />;
          })}
        </View>
      ) : (
        <Text v="body3" color="textSecondary">Nothing to choose yet. Add these in setup first.</Text>
      ))}
      {error ? <Text v="body3" color="errorText">{error}</Text> : null}
    </View>
  );
}
