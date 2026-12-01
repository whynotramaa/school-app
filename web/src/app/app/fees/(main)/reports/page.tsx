import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadFeeReport } from "../../data";
import { ReportsClient } from "./reports-client";

export const metadata: Metadata = { title: "Fee reports" };

export default async function ReportsPage({ searchParams }: PageProps<"/app/fees/reports">) {
  const ctx = await requireYear();
  return (
    <PageBody>
      <ReportsClient {...await loadFeeReport(ctx, await searchParams)} />
    </PageBody>
  );
}
