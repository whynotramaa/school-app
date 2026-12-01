import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadStructure } from "../../data";
import { ConcessionsClient } from "./concessions-client";
import { StructureClient } from "./structure-client";

export const metadata: Metadata = { title: "Fee structure" };

export default async function StructurePage() {
  const ctx = await requireYear();
  const { structure, concessions } = await loadStructure(ctx);
  return (
    <PageBody>
      <StructureClient {...structure} />
      <ConcessionsClient {...concessions} />
    </PageBody>
  );
}
