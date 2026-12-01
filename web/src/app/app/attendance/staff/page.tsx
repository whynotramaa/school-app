import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { LEADERS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadStaffAttendance } from "../data";
import { StaffAttendanceClient } from "./staff-client";

export const metadata: Metadata = { title: "Staff attendance" };

export default async function StaffAttendancePage({ searchParams }: PageProps<"/app/attendance/staff">) {
  const ctx = await requireSchool([...LEADERS, "office"]);
  const data = await loadStaffAttendance(ctx, await searchParams);
  return (
    <PageBody>
      <StaffAttendanceClient key={data.on} {...data} />
    </PageBody>
  );
}
