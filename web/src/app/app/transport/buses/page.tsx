import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadBuses } from "../data";
import { BusesClient } from "./buses-client";

export const metadata: Metadata = { title: "Buses" };

export default async function Page() {
  const ctx = await requireSchool(TRANSPORT);
  return (
    <PageBody>
      <BusesClient {...await loadBuses(ctx)} />
    </PageBody>
  );
}
