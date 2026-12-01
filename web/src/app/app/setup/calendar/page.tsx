import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadCalendarSetup } from "../data";
import { CalendarClient } from "./calendar-client";

export const metadata: Metadata = { title: "School calendar" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <PageBody narrow>
      <CalendarClient {...await loadCalendarSetup(ctx)} />
    </PageBody>
  );
}
