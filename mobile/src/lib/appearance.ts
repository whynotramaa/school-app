import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";
import * as SecureStore from "expo-secure-store";

export type AppearancePref = "light" | "dark" | "system";

const KEY = "campus.appearance";
let pref: AppearancePref = "light";
const listeners = new Set<() => void>();

function apply(next: AppearancePref) {
  pref = next;
  Appearance.setColorScheme(next === "system" ? "unspecified" : next);
  listeners.forEach((l) => l());
}

apply("light");

export async function initAppearance() {
  const saved = await SecureStore.getItemAsync(KEY).catch(() => null);
  if (saved === "dark" || saved === "system") apply(saved);
}

export function setAppearance(next: AppearancePref) {
  apply(next);
  void SecureStore.setItemAsync(KEY, next).catch(() => undefined);
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function useAppearance() {
  return useSyncExternalStore(subscribe, () => pref);
}
