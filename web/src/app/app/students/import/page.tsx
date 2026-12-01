import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { getSections } from "@/server/queries";
import { ImportClient } from "./import-client";

export const metadata: Metadata = { title: "Import students" };

export default async function ImportPage() {
  const ctx = await requireSchool(RECORDS);
  const sections = await getSections(ctx.schoolId);
  return (
    <>
      <PageHeader title="Import students" subtitle="Bring your whole school in from one Excel sheet." back={{ href: "/app/students", label: "Students" }} />
      <PageBody narrow>
        <ImportClient sectionLabels={sections.map((s) => s.label)} />
      </PageBody>
    </>
  );
}
