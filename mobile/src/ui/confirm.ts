import { ask } from "./dialog";

export function confirm(title: string, body: string | undefined, label: string, onYes: () => void, destructive = true) {
  ask(title, body, [{ label, onPress: onYes, destructive }]);
}
