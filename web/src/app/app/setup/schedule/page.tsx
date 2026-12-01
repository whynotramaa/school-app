import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadSchedule } from "../data";
import { ScheduleClient } from "./schedule-client";

export const metadata: Metadata = { title: "Bell schedule" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <PageBody narrow>
      <ScheduleClient {...await loadSchedule(ctx)} />
    </PageBody>
  );
}
