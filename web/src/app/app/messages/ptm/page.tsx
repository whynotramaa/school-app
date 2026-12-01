import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { CLASSWORK } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadPtm } from "../data";
import { PtmClient } from "./ptm-client";

export const metadata: Metadata = { title: "Parent-teacher meetings" };

export default async function PtmPage({ searchParams }: PageProps<"/app/messages/ptm">) {
  const ctx = await requireYear([...CLASSWORK, "office"]);
  return (
    <PageBody>
      <PtmClient {...await loadPtm(ctx, await searchParams)} />
    </PageBody>
  );
}
