import { useSyncExternalStore } from "react";
import * as SecureStore from "expo-secure-store";
import { readSetting } from "~/lib/settings";

const KEY = "campus.onboarded";
let state = readSetting(KEY) === "1";
const listeners = new Set<() => void>();

function set(next: boolean) {
  state = next;
  listeners.forEach((l) => l());
}

export function finishOnboarding() {
  set(true);
  void SecureStore.setItemAsync(KEY, "1").catch(() => undefined);
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function useOnboarded() {
  return useSyncExternalStore(subscribe, () => state);
}
