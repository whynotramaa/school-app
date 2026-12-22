import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";
import * as SecureStore from "expo-secure-store";

import { readSetting } from "./settings";

export type AppearancePref = "light" | "dark" | "system";

const KEY = "campus.appearance";
let pref: AppearancePref = "light";
const listeners = new Set<() => void>();

function apply(next: AppearancePref, defer = false) {
  pref = next;
  listeners.forEach((l) => l());
  const scheme = () => pref === next && Appearance.setColorScheme(next === "system" ? "unspecified" : next);
  if (defer) requestAnimationFrame(() => setTimeout(scheme, 0));
  else scheme();
}

const saved = readSetting(KEY);
apply(saved === "dark" || saved === "system" ? saved : "light");

export function setAppearance(next: AppearancePref) {
  apply(next, true);
  void SecureStore.setItemAsync(KEY, next).catch(() => undefined);
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function useAppearance() {
  return useSyncExternalStore(subscribe, () => pref);
}
