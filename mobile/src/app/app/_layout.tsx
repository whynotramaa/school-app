import { Stack } from "expo-router";
import { AccountContext, type School } from "~/lib/account";
import { stackOptions } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Canvas, useColors } from "~/ui";

export default function AppLayout() {
  const c = useColors();
  const account = useLoad("account.state");
  if (!account.data?.school || !account.data.role) return null;
  return (
    <AccountContext value={account.data as School}>
      <Stack screenOptions={{ ...stackOptions(c), headerShown: false }} screenLayout={({ children }) => <Canvas>{children}</Canvas>}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "" }} />
        <Stack.Screen name="search" options={{ presentation: "modal", title: "Search", headerShown: true }} />
      </Stack>
    </AccountContext>
  );
}
