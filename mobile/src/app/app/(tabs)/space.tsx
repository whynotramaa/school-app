import type { ComponentType } from "react";
import type { Role } from "@campus/core/roles";
import { useSchool } from "~/lib/account";
import { TabScene } from "~/ui";
import Audit from "../audit";
import Classroom from "../classroom/index";
import Driver from "../driver/index";
import Fees from "../fees/index";
import FrontOffice from "../front-office/index";
import Setup from "../setup/index";
import Transport from "../transport/index";

const SCREENS: Record<Role, ComponentType> = {
  student: Classroom,
  teacher: Classroom,
  coordinator: Classroom,
  principal: Setup,
  owner: Audit,
  accountant: Fees,
  office: FrontOffice,
  transport: Transport,
  driver: Driver,
};

export default function Space() {
  const { role } = useSchool();
  const Screen = SCREENS[role];
  return (
    <TabScene value>
      <Screen />
    </TabScene>
  );
}
