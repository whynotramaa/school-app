import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadVisitorLog } from "./data";
import { VisitorsClient } from "./visitors-client";

export const metadata: Metadata = { title: "Visitors" };

export default async function VisitorsPage({ searchParams }: PageProps<"/app/front-office">) {
  const ctx = await requireSchool([...RECORDS, "teacher"]);
  if (!RECORDS.includes(ctx.role)) redirect("/app/front-office/gate-passes");
  return (
    <PageBody>
      <VisitorsClient {...await loadVisitorLog(ctx, await searchParams)} />
    </PageBody>
  );
}
