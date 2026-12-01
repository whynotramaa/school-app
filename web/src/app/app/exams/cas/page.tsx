import type { Metadata } from "next";
import { EmptyState } from "@/campus";
import { PageBody, PageHeader } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadCas } from "../data";
import { CasClient } from "./cas-client";

export const metadata: Metadata = { title: "Continuous assessment" };

export default async function CasPage({ searchParams }: PageProps<"/app/exams/cas">) {
  const ctx = await requireYear(TEACHING);
  const { empty, sheet } = await loadCas(ctx, await searchParams);
  return (
    <>
      <PageHeader title="Continuous assessment" subtitle="Rate each student on indicators from 1 to 4, term by term." back={{ href: "/app/exams", label: "Exams" }} />
      <PageBody>
        {!sheet ? (
          <div className="cp-card">
            <EmptyState module="exams" title={empty === "sections" ? "No basic level sections for you" : "Add terms first"} body={empty === "sections" ? "Continuous assessment is for basic level classes. Class teachers see their own section." : "Continuous assessment is recorded per term. Add terms under school setup, then come back."} />
          </div>
        ) : (
          <CasClient key={`${sheet.termId}${sheet.sectionId}${sheet.subjectId}`} {...sheet} />
        )}
      </PageBody>
    </>
  );
}
