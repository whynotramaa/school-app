import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadCalendarSetup } from "../setup/data";
import { CalendarClient } from "../setup/calendar/calendar-client";

export const metadata: Metadata = { title: "School calendar" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <>
      <PageHeader title="School calendar" subtitle="Holidays, exam weeks and school events." />
      <PageBody narrow>
        <CalendarClient {...await loadCalendarSetup(ctx)} />
      </PageBody>
    </>
  );
}
