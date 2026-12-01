import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadSubjectsSetup } from "../data";
import { SubjectsClient } from "./subjects-client";

export const metadata: Metadata = { title: "Subjects" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <SubjectsClient {...await loadSubjectsSetup(ctx)} />
    </PageBody>
  );
}
