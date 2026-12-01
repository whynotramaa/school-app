import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { ACADEMIC } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { enrollmentReport } from "@/server/reports";
import { EnrollmentClient } from "./enrollment-client";

export const metadata: Metadata = { title: "Enrollment report" };

export default async function EnrollmentReportPage() {
  const ctx = await requireYear(ACADEMIC);
  const report = await enrollmentReport(ctx);
  return (
    <>
      <PageHeader title="Enrollment" subtitle={`Active students and movement in BS ${report.year}.`} back={{ href: "/app/reports", label: "Reports" }} />
      <PageBody>
        <EnrollmentClient rows={report.rows} months={report.months} />
      </PageBody>
    </>
  );
}
