import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadStudents } from "./data";
import { StudentsClient } from "./students-client";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage() {
  const ctx = await requireSchool([...RECORDS, "teacher", "accountant"]);
  const data = await loadStudents(ctx);
  const { rows, canEdit } = data;
  return (
    <>
      <PageHeader
        title="Students"
        subtitle={`${rows.filter((r) => r.status === "active").length} active${ctx.year ? ` in BS ${ctx.year.bsYear}` : ""}`}
        actions={
          canEdit && (
            <Link href="/app/students/import" className="cp-btn cp-btn--secondary">Import from Excel</Link>
          )
        }
      />
      <PageBody>
        <StudentsClient {...data} />
      </PageBody>
    </>
  );
}
