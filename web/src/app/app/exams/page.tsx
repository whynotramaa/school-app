import type { Metadata } from "next";
import Link from "next/link";
import { PageBody, PageHeader } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadExams } from "./data";
import { ExamsClient } from "./exams-client";

export const metadata: Metadata = { title: "Exams" };

export default async function ExamsPage() {
  const ctx = await requireYear(TEACHING);
  const { yearBs, ...data } = await loadExams(ctx);
  return (
    <>
      <PageHeader title="Exams" subtitle={`BS ${yearBs}`} actions={<Link href="/app/exams/cas" className="cp-btn cp-btn--secondary">Continuous assessment</Link>} />
      <PageBody>
        <ExamsClient {...data} />
      </PageBody>
    </>
  );
}
