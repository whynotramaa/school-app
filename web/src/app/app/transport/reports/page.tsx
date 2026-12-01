import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadTripReport } from "../data";
import { ReportsClient } from "./reports-client";

export const metadata: Metadata = { title: "Trip reports" };

export default async function Page({ searchParams }: PageProps<"/app/transport/reports">) {
  const ctx = await requireSchool(TRANSPORT);
  return (
    <PageBody>
      <ReportsClient {...await loadTripReport(ctx, await searchParams)} />
    </PageBody>
  );
}
