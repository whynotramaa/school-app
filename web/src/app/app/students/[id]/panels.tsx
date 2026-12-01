import { FINANCE, RECORDS, TEACHING } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { AttendancePanel } from "./attendance-panel";
import { FeesPanel } from "./fees-panel";
import { PickupPanel } from "./pickup-panel";
import { ResultsPanel } from "./results-panel";

export async function StudentPanels({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  return (
    <>
      <AttendancePanel studentId={studentId} ctx={ctx} />
      {TEACHING.includes(ctx.role) && <ResultsPanel studentId={studentId} ctx={ctx} />}
      {FINANCE.includes(ctx.role) && <FeesPanel studentId={studentId} ctx={ctx} />}
      {RECORDS.includes(ctx.role) && <PickupPanel studentId={studentId} ctx={ctx} />}
    </>
  );
}
