import { Tabs } from "expo-router/tabs";
import { TabSwipe } from "~/features/home/tab-swipe";
import { ROLE_TAB, useSchool } from "~/lib/account";
import { FloatingTabBar, useColors, type TabMeta } from "~/ui";

export default function TabsLayout() {
  const c = useColors();
  const { role } = useSchool();
  const space = ROLE_TAB[role];
  const meta: TabMeta = { index: ["Home", "home"], menu: ["Explore", "grid"], notices: ["Notices", "megaphone"], space: [space.label, space.icon] };
  return (
    <Tabs
      screenLayout={(props) => <TabSwipe {...props} />}
      tabBar={(props) => <FloatingTabBar {...props} meta={meta} />}
      screenOptions={{ headerShown: false, lazy: false, animation: "shift", sceneStyle: { backgroundColor: c.bgCanvas } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="notices" />
      <Tabs.Screen name="space" />
    </Tabs>
  );
}
