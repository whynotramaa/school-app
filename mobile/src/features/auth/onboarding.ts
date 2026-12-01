import { useSyncExternalStore } from "react";
import * as SecureStore from "expo-secure-store";

const KEY = "campus.onboarded";
let state: boolean | null = null;
const listeners = new Set<() => void>();

function set(next: boolean) {
  state = next;
  listeners.forEach((l) => l());
}

export async function loadOnboarded() {
  const saved = await SecureStore.getItemAsync(KEY).catch(() => null);
  set(saved === "1");
}

export function finishOnboarding() {
  set(true);
  void SecureStore.setItemAsync(KEY, "1").catch(() => undefined);
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function useOnboarded() {
  return useSyncExternalStore(subscribe, () => state);
}
