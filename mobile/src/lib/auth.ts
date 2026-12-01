import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient, organizationClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [expoClient({ scheme: "campus", storagePrefix: "campus", storage: SecureStore }), emailOTPClient(), organizationClient()],
});
