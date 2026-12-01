import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadStaffLeave } from "./data";
import { StaffLeaveClient } from "./staff-leave-client";

export const metadata: Metadata = { title: "Leave" };

export default async function LeavePage() {
  const ctx = await requireYear();
  return (
    <PageBody>
      <StaffLeaveClient {...await loadStaffLeave(ctx)} />
    </PageBody>
  );
}
