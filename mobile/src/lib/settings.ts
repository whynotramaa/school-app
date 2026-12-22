import * as SecureStore from "expo-secure-store";

export function readSetting(key: string) {
  try {
    return SecureStore.getItem(key);
  } catch {
    return null;
  }
}
