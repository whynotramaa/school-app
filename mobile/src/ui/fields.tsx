import { useMemo, useState, type ReactNode } from "react";
import { Switch as RNSwitch, TextInput, View, type TextInputProps } from "react-native";
import { Icon } from "./icon";
import { Press } from "./press";
import { Sheet } from "./sheet";
import { Text } from "./text";
import { font, themed, useColors } from "./theme";

export type Option = { value: string; label: string; hint?: string };

export function Field({ label, error, hint, children, required }: { label?: string; error?: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      {label && <Text v="label2" color="textSecondary">{label}{required ? " *" : ""}</Text>}
      {children}
      {error ? <Text v="body3" color="errorText" accessibilityRole="alert">{error}</Text> : hint ? <Text v="body3" color="textTertiary">{hint}</Text> : null}
    </View>
  );
}

type TextFieldProps = Omit<TextInputProps, "value" | "onChangeText"> & { label?: string; error?: string; hint?: string; value: string; onChangeText: (v: string) => void; icon?: string; required?: boolean };

export function TextField({ label, error, hint, icon, multiline, style, required, ...props }: TextFieldProps) {
  const s = useStyles();
  const c = useColors();
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <View style={[s.box, icon === "search" && s.search, multiline && s.multiline, focused && s.focused, !!error && s.invalid]}>
        {icon && <Icon name={icon} size={18} color="textTertiary" />}
        <TextInput
          placeholderTextColor={c.textTertiary}
          selectionColor={c.brand}
          accessibilityLabel={label}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxFontSizeMultiplier={1.6}
          {...props}
          style={[s.input, { color: c.textPrimary }, multiline && { minHeight: 96 }, style]}
        />
      </View>
    </Field>
  );
}

export function Select({ label, value, options, onChange, error, placeholder = "Choose", hint, required, searchable }: { label?: string; value: string | null | undefined; options: Option[]; onChange: (v: string) => void; error?: string; placeholder?: string; hint?: string; required?: boolean; searchable?: boolean }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <Press onPress={() => setOpen(true)} scaleTo={0.99} style={[s.box, !!error && s.invalid]} accessibilityLabel={`${label ?? "Choose"}, ${current?.label ?? placeholder}`} accessibilityHint="Opens a list of choices">
        <Text v="body1" color={current ? "textPrimary" : "textTertiary"} numberOfLines={1} style={{ flex: 1 }}>{current?.label ?? placeholder}</Text>
        <Icon name="chevron-down" size={18} color="textTertiary" />
      </Press>
      <Picker open={open} onClose={() => setOpen(false)} title={label ?? placeholder} options={options} selected={value ? [value] : []} searchable={searchable ?? options.length > 8} onPick={(v) => { onChange(v); setOpen(false); }} />
    </Field>
  );
}

export function MultiSelect({ label, values, options, onChange, error, placeholder = "Choose" }: { label?: string; values: string[]; options: Option[]; onChange: (v: string[]) => void; error?: string; placeholder?: string }) {
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const summary = values.length === 0 ? placeholder : values.length <= 2 ? options.filter((o) => values.includes(o.value)).map((o) => o.label).join(", ") : `${values.length} selected`;
  return (
    <Field label={label} error={error}>
      <Press onPress={() => setOpen(true)} scaleTo={0.99} style={[s.box, !!error && s.invalid]} accessibilityLabel={`${label ?? "Choose"}, ${summary}`}>
        <Text v="body1" color={values.length ? "textPrimary" : "textTertiary"} numberOfLines={1} style={{ flex: 1 }}>{summary}</Text>
        <Icon name="chevron-down" size={18} color="textTertiary" />
      </Press>
      <Picker open={open} onClose={() => setOpen(false)} title={label ?? placeholder} options={options} selected={values} searchable={options.length > 8} onPick={(v) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])} multi />
    </Field>
  );
}

type PickerProps = { options: Option[]; selected: string[]; onPick: (v: string) => void; searchable: boolean; multi?: boolean };

function Picker({ open, onClose, title, ...props }: PickerProps & { open: boolean; onClose: () => void; title: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Choices {...props} />
    </Sheet>
  );
}

const PAGE = 40;

function Choices({ options, selected, onPick, searchable, multi }: PickerProps) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(() => Math.max(PAGE, options.findIndex((o) => o.value === selected[0]) + 10));
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);
  return (
    <>
      {searchable && <TextField value={query} onChangeText={setQuery} placeholder="Search" icon="search" autoCorrect={false} />}
      <View style={{ gap: 4 }}>
        {shown.length === 0 && <Text v="body2" color="textSecondary">Nothing matches.</Text>}
        {shown.slice(0, limit).map((o) => (
          <Choice key={o.value} label={o.label} hint={o.hint} on={selected.includes(o.value)} multi={multi} onPress={() => onPick(o.value)} />
        ))}
        {shown.length > limit && <Choice label={`Show ${Math.min(PAGE, shown.length - limit)} more`} on={false} onPress={() => setLimit(limit + PAGE)} />}
      </View>
    </>
  );
}

function Choice({ label, hint, on, multi, onPress }: { label: string; hint?: string; on: boolean; multi?: boolean; onPress: () => void }) {
  const s = useStyles();
  return (
    <Press onPress={onPress} scaleTo={0.99} style={[s.choice, on && s.choiceOn]} accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ checked: on }} accessibilityLabel={label}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text v="label1">{label}</Text>
        {hint && <Text v="body3" color="textSecondary">{hint}</Text>}
      </View>
      {on && <Icon name="check" size={18} color="brandText" />}
    </Press>
  );
}

export function SwitchRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 16, minHeight: 44 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text v="label1">{label}</Text>
        {hint && <Text v="body3" color="textSecondary">{hint}</Text>}
      </View>
      <RNSwitch value={value} onValueChange={(v) => { onChange(v); }} trackColor={{ true: c.brand, false: c.borderModerate }} thumbColor={c.bg} accessibilityLabel={label} />
    </View>
  );
}

export function ToggleChip({ label, on, onPress, count }: { label: string; on: boolean; onPress: () => void; count?: number }) {
  const s = useStyles();
  return (
    <Press onPress={() => { onPress(); }} style={[s.chip, on && s.chipOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={count === undefined ? label : `${label}, ${count}`}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text v="label2" color={on ? "onInk" : "textPrimary"}>{label}</Text>
        {count === undefined ? null : <Text v="label2" color={on ? "onInk" : "textTertiary"} style={on ? { opacity: 0.7 } : undefined}>{count}</Text>}
      </View>
    </Press>
  );
}

export function Chips({ value, options, onChange }: { value: string; options: Option[]; onChange: (v: string) => void }) {
  const s = useStyles();
  return (
    <View style={s.chips} accessibilityRole="radiogroup">
      {options.map((o) => (
        <Press key={o.value} onPress={() => { onChange(o.value); }} style={[s.chip, o.value === value && s.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }} accessibilityLabel={o.label}>
          <Text v="label2" color={o.value === value ? "onInk" : "textPrimary"}>{o.label}</Text>
        </Press>
      ))}
    </View>
  );
}

const useStyles = themed((c) => ({
  box: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: c.borderModerate, backgroundColor: c.bg },
  search: { minHeight: 52, borderRadius: 26, paddingHorizontal: 20, borderColor: c.borderSubtle },
  multiline: { alignItems: "flex-start", paddingVertical: 12 },
  focused: { borderColor: c.brand, borderWidth: 1.5 },
  invalid: { borderColor: c.error },
  input: { flex: 1, fontFamily: font(400), fontSize: 16, paddingVertical: 12 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 },
  choiceOn: { backgroundColor: c.brandTint },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, justifyContent: "center", backgroundColor: c.bgSecondary },
  chipOn: { backgroundColor: c.inkFill },
}));
