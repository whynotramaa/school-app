import { router, type Href } from "expo-router";
import type { Colors } from "~/ui/theme";
import { type } from "~/ui/theme";

export const stackOptions = (c: Colors) =>
  ({
    headerShadowVisible: false,
    headerStyle: { backgroundColor: c.bgCanvas },
    headerTintColor: c.textPrimary,
    headerTitleStyle: { fontFamily: type.title2.fontFamily, fontSize: 17, color: c.textPrimary },
    headerBackButtonDisplayMode: "minimal",
    contentStyle: { backgroundColor: c.bgCanvas },
    animation: "default",
    freezeOnBlur: true,
  }) as const;

export const go = (href: string) => router.push(href as Href);
