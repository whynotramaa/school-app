"use server";

import { z } from "zod";
import { ACADEMIC } from "@campus/core/roles";
import { action } from "@/server/action";
import { toXlsx } from "@/server/excel";
import { enrollmentReport } from "@/server/reports";

export const exportEnrollment = action(ACADEMIC, z.object({ part: z.enum(["sections", "months"]) }), async ({ part }, ctx) => {
  const report = await enrollmentReport(ctx);
  if (part === "months") {
    return toXlsx("Admissions and leavers", [
      { header: "BS month", value: (r: (typeof report.months)[number]) => r.month },
      { header: "New admissions", value: (r) => r.admitted },
      { header: "Leavers", value: (r) => r.left },
    ], report.months);
  }
  return toXlsx("Enrollment", [
    { header: "Grade", value: (r: (typeof report.rows)[number]) => r.grade },
    { header: "Section", value: (r) => r.section },
    { header: "Female", value: (r) => r.female },
    { header: "Male", value: (r) => r.male },
    { header: "Other or unknown", value: (r) => r.other },
    { header: "Total", value: (r) => r.total },
  ], report.rows);
});
