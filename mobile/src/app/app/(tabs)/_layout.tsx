import { startTransition, useEffect, useState } from "react";
import type { Role } from "@campus/core/roles";
import { Tabs } from "expo-router/tabs";
import { TabSwipe } from "~/features/home/tab-swipe";
import { ROLE_TAB, useSchool } from "~/lib/account";
import { preload } from "~/lib/query";
import type { Proc } from "~/lib/rpc";
import { FloatingTabBar, type TabMeta } from "~/ui";

const SPACE_DATA: Partial<Record<Role, Proc>> = {
  student: "classroom.list",
  teacher: "classroom.list",
  coordinator: "classroom.list",
  accountant: "fees.overview",
  transport: "transport.board",
  driver: "driver.today",
};
const TABS = ["index", "menu", "notices", "space"];

function useWarmTabs(role: Role) {
  const [warm, setWarm] = useState(0);
  useEffect(() => {
    if (warm >= TABS.length - 1) return;
    const timer = setTimeout(() => {
      const next = warm + 1;
      const data = TABS[next] === "notices" ? "notices.list" : TABS[next] === "space" ? SPACE_DATA[role] : undefined;
      if (data) preload(data);
      startTransition(() => setWarm(next));
    }, warm ? 300 : 900);
    return () => clearTimeout(timer);
  }, [warm, role]);
  return warm;
}

export default function TabsLayout() {
  const { role } = useSchool();
  const warm = useWarmTabs(role);
  const space = ROLE_TAB[role];
  const meta: TabMeta = { index: ["Home", "home"], menu: ["Explore", "grid"], notices: ["Notices", "megaphone"], space: [space.label, space.icon] };
  return (
    <Tabs
      screenLayout={(props) => <TabSwipe {...props} />}
      tabBar={(props) => <FloatingTabBar {...props} meta={meta} />}
      screenOptions={{ headerShown: false, animation: "shift", sceneStyle: { backgroundColor: "transparent" } }}
    >
      {TABS.map((name, i) => <Tabs.Screen key={name} name={name} options={{ lazy: i > warm }} />)}
    </Tabs>
  );
}
