import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireSchool } from "@/server/context";
import { loadStructureSetup } from "../data";
import { StructureClient } from "./structure-client";

export const metadata: Metadata = { title: "Grades and sections" };

export default async function Page() {
  const ctx = await requireSchool();
  return (
    <PageBody>
      <StructureClient {...await loadStructureSetup(ctx)} />
    </PageBody>
  );
}
