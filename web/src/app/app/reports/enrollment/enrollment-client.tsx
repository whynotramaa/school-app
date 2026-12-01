"use client";

import { DataTable, EmptyState } from "@/campus";
import { Section } from "@/components/kit/page";
import { ExportButton } from "@/components/kit/export-button";
import { exportEnrollment } from "../actions";

type Row = { id: string; grade: string; section: string; female: number; male: number; other: number; total: number };
type Month = { month: string; admitted: number; left: number };

export function EnrollmentClient({ rows, months }: { rows: Row[]; months: Month[] }) {
  const total = rows.reduce((a, r) => a + r.total, 0);
  return (
    <>
      <Section title="By grade and section" description={`${total.toLocaleString("en-IN")} active students.`} actions={<ExportButton action={() => exportEnrollment({ part: "sections" })} filename="enrollment" />}>
        {rows.length === 0 ? (
          <div className="cp-card"><EmptyState module="academics" title="No sections yet" body="Create sections in setup, then enroll students." /></div>
        ) : (
          <DataTable
            rows={rows}
            rowKey="id"
            pageSize={25}
            columns={[
              { key: "grade", label: "Grade", sortable: true },
              { key: "section", label: "Section" },
              { key: "female", label: "Female", align: "right" },
              { key: "male", label: "Male", align: "right" },
              { key: "other", label: "Other or unknown", align: "right" },
              { key: "total", label: "Total", align: "right", sortable: true },
            ]}
          />
        )}
      </Section>
      <Section title="Admissions and leavers" description="By Bikram Sambat month, from joining and leaving dates." actions={<ExportButton action={() => exportEnrollment({ part: "months" })} filename="admissions-and-leavers" />}>
        <DataTable
          rows={months}
          rowKey="month"
          pageSize={12}
          columns={[
            { key: "month", label: "Month" },
            { key: "admitted", label: "New admissions", align: "right" },
            { key: "left", label: "Leavers", align: "right" },
          ]}
        />
      </Section>
    </>
  );
}
