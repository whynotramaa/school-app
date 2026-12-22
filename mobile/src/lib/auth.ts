import { createAuthClient } from "better-auth/react";
import { expoClient, getCookie, getSetCookie } from "@better-auth/expo/client";
import { emailOTPClient, organizationClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";

const SESSION_DATA = "session_data";
let shortcut = { cookie: "", jar: "{}" };

export async function sessionCookie() {
  const cookie = await authClient.getCookie();
  if (cookie !== shortcut.cookie || cookie.includes(SESSION_DATA)) return cookie;
  const cached = getCookie(shortcut.jar);
  return cached ? `${cookie}; ${cached}` : cookie;
}

// The server signs a five minute session cookie on reads. Sending it back skips the session lookup.
export async function rememberSession(setCookie: string | null, sent: string) {
  if (!setCookie?.includes(SESSION_DATA)) return;
  const cookie = await authClient.getCookie();
  if (!cookie || !sent.startsWith(cookie)) return;
  const jar = JSON.parse(getSetCookie(setCookie)) as Record<string, unknown>;
  shortcut = { cookie, jar: JSON.stringify(Object.fromEntries(Object.entries(jar).filter(([name]) => name.includes(SESSION_DATA)))) };
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

const memory = new Map<string, string | null>();

const storage = {
  getItem(key: string) {
    if (!memory.has(key)) memory.set(key, SecureStore.getItem(key));
    return memory.get(key) ?? null;
  },
  async getItemAsync(key: string) {
    if (!memory.has(key)) {
      const value = await SecureStore.getItemAsync(key);
      if (!memory.has(key)) memory.set(key, value);
    }
    return memory.get(key) ?? null;
  },
  setItem(key: string, value: string) {
    memory.set(key, value);
    SecureStore.setItem(key, value);
  },
  async setItemAsync(key: string, value: string) {
    memory.set(key, value);
    await SecureStore.setItemAsync(key, value);
  },
};

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [expoClient({ scheme: "campus", storagePrefix: "campus", storage }), emailOTPClient(), organizationClient()],
});
