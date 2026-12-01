import { useEffect, useId, useSyncExternalStore } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { Sheet } from "./sheet";

export type DialogAction = { label: string; onPress?: () => void; destructive?: boolean };
type Dialog = { title: string; body?: string; actions: DialogAction[]; open: boolean };

let current: Dialog | null = null;
let hosts: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function ask(title: string, body: string | undefined, actions: DialogAction[]) {
  current = { title, body, actions, open: true };
  emit();
}

function close() {
  if (!current) return;
  current = { ...current, open: false };
  emit();
}

export function DialogHost() {
  const id = useId();
  const d = useSyncExternalStore(subscribe, () => current);
  const top = useSyncExternalStore(subscribe, () => hosts[hosts.length - 1]);
  useEffect(() => {
    hosts = [...hosts, id];
    emit();
    return () => {
      hosts = hosts.filter((h) => h !== id);
      emit();
    };
  }, [id]);
  if (!d || top !== id) return null;
  return (
    <Sheet open={d.open} onClose={close} title={d.title} description={d.body} scroll={false}>
      <View style={{ gap: 12 }}>
        {d.actions.map((a) => (
          <Button
            key={a.label}
            label={a.label}
            variant={a.destructive ? "danger" : "secondary"}
            size="lg"
            block
            onPress={() => {
              close();
              a.onPress?.();
            }}
          />
        ))}
        <Button label="Cancel" variant="ghost" size="lg" block onPress={close} />
      </View>
    </Sheet>
  );
}
