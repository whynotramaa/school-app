import { useState, type ReactNode } from "react";
import { useAct } from "~/lib/query";
import type { Input, Output, Proc } from "~/lib/rpc";
import { Button } from "./button";
import { Sheet } from "./sheet";

export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState(initial);
  const set = <K extends keyof T>(key: K, value: T[K]) => setValues((v) => ({ ...v, [key]: value }));
  const text = <K extends keyof T>(key: K) => ({ value: String(values[key] ?? ""), onChangeText: (v: string) => set(key, v as T[K]) });
  return { values, set, text, setValues, reset: () => setValues(initial) };
}

type Props<N extends Proc> = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel: string;
  action: N;
  input: () => Input<N>;
  success?: string | ((data: Output<N>) => string);
  onDone?: (data: Output<N>) => void;
  danger?: boolean;
  children: (errors: Record<string, string>) => ReactNode;
};

export function FormSheet<N extends Proc>({ open, onClose, title, description, submitLabel, action, input, success, onDone, danger, children }: Props<N>) {
  const act = useAct(action, {
    success,
    onSuccess: (data) => {
      onClose();
      onDone?.(data);
    },
  });
  return (
    <Sheet
      open={open}
      onClose={() => {
        act.setErrors({});
        onClose();
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button label="Cancel" variant="secondary" onPress={onClose} />
          <Button label={submitLabel} variant={danger ? "danger" : "primary"} loading={act.pending} onPress={() => act.run(input())} grow />
        </>
      }
    >
      {children(act.errors)}
    </Sheet>
  );
}

export function useSheet<T = true>() {
  const [value, setValue] = useState<T | null>(null);
  return { open: value !== null, value, show: (v?: T) => setValue((v ?? true) as T), close: () => setValue(null) };
}
