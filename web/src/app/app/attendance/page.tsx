import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK, TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { Card, EmptyState } from "@/campus";
import { loadRollCall } from "./data";
import { RollCall } from "./roll-call";

export const metadata: Metadata = { title: "Attendance" };

export default async function AttendancePage({ searchParams }: PageProps<"/app/attendance">) {
  const ctx = await requireYear([...TEACHING, "office"]);
  if (!ctx.roles.some((r) => CLASSWORK.includes(r))) redirect(ctx.roles.some((r) => TEACHING.includes(r)) ? "/app/attendance/reports" : "/app/attendance/staff");
  const data = await loadRollCall(ctx, await searchParams);
  if (!data) {
    return (
      <PageBody>
        <Card>
          <EmptyState module="attendance" title="No sections to take attendance for" body="You will see a section here once you are its class teacher or are assigned a subject in it." />
        </Card>
      </PageBody>
    );
  }
  return (
    <PageBody>
      <RollCall key={`${data.sectionId}-${data.on}-${data.periodId}`} {...data} />
    </PageBody>
  );
}
