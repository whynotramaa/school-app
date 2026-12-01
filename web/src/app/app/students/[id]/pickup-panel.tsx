import type { Ctx } from "@/server/context";
import { studentPickup } from "@/server/student-records";
import { PickupClient } from "./pickup-client";

export async function PickupPanel({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  return <PickupClient studentId={studentId} people={await studentPickup(ctx, studentId)} />;
}
