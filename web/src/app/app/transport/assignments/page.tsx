import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadAssignments } from "../data";
import { AssignmentsClient } from "./assignments-client";

export const metadata: Metadata = { title: "Transport assignments" };

export default async function Page() {
  const ctx = await requireYear(TRANSPORT);
  return (
    <PageBody>
      <AssignmentsClient {...await loadAssignments(ctx)} />
    </PageBody>
  );
}
