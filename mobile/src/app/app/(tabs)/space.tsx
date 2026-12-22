import type { ComponentType } from "react";
import type { Role } from "@campus/core/roles";
import { useSchool } from "~/lib/account";
import { TabScene } from "~/ui";

const SCREENS: Record<Role, () => ComponentType> = {
  student: () => require("../classroom/index").default,
  teacher: () => require("../classroom/index").default,
  coordinator: () => require("../classroom/index").default,
  principal: () => require("../setup/index").default,
  owner: () => require("../audit").default,
  accountant: () => require("../fees/index").default,
  office: () => require("../front-office/index").default,
  transport: () => require("../transport/index").default,
  driver: () => require("../driver/index").default,
};

export default function Space() {
  const { role } = useSchool();
  const Screen = SCREENS[role]();
  return (
    <TabScene value>
      <Screen />
    </TabScene>
  );
}
