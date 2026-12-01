import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadGatePassLog } from "../data";
import { GatePassesClient } from "./gate-passes-client";

export const metadata: Metadata = { title: "Gate passes" };

export default async function GatePassesPage() {
  const ctx = await requireSchool([...RECORDS, "teacher"]);
  return (
    <PageBody>
      <GatePassesClient {...await loadGatePassLog(ctx)} />
    </PageBody>
  );
}
