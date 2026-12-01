import type { Status } from "./ui";

export const STAGES = ["enquiry", "applied", "test_scheduled", "result", "offer", "admitted", "declined"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  enquiry: "Enquiry",
  applied: "Applied",
  test_scheduled: "Test scheduled",
  result: "Result",
  offer: "Offer",
  admitted: "Admitted",
  declined: "Declined",
};

export const STAGE_PILL: Record<Stage, Status> = {
  enquiry: "new",
  applied: "submitted",
  test_scheduled: "waiting",
  result: "pending",
  offer: "live",
  admitted: "approved",
  declined: "rejected",
};

export const INTAKE_LABEL = { main: "Main intake", plus_two: "+2 intake" } as const;

export function cycleState(cycle: { opensOn: string; closesOn: string }, today: string) {
  if (today < cycle.opensOn) return "upcoming" as const;
  return today > cycle.closesOn ? ("closed" as const) : ("open" as const);
}

export function rankMerit<T extends { testScore: number | null }>(rows: T[]) {
  const scored = rows.filter((r): r is T & { testScore: number } => r.testScore !== null).sort((a, b) => b.testScore - a.testScore);
  let last = { score: NaN, rank: 0 };
  return scored.map((row, i) => {
    if (row.testScore !== last.score) last = { score: row.testScore, rank: i + 1 };
    return { ...row, rank: last.rank };
  });
}
