import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadInfirmaryLog } from "../data";
import { InfirmaryClient } from "./infirmary-client";

export const metadata: Metadata = { title: "Infirmary" };

export default async function InfirmaryPage() {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <InfirmaryClient {...await loadInfirmaryLog(ctx)} />
    </PageBody>
  );
}
