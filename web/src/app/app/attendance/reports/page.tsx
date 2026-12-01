import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadAttendanceReport } from "../data";
import { ReportsClient } from "./reports-client";

export const metadata: Metadata = { title: "Attendance reports" };

export default async function ReportsPage({ searchParams }: PageProps<"/app/attendance/reports">) {
  const ctx = await requireYear(TEACHING);
  return (
    <PageBody>
      <ReportsClient {...await loadAttendanceReport(ctx, await searchParams)} />
    </PageBody>
  );
}
