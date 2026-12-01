import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { requireYear } from "@/server/context";
import { loadDuesList } from "../../data";
import { DuesClient } from "./dues-client";

export const metadata: Metadata = { title: "Dues" };

export default async function DuesPage() {
  const ctx = await requireYear();
  return (
    <PageBody>
      <DuesClient {...await loadDuesList(ctx)} />
    </PageBody>
  );
}
