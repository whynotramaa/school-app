import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadRoutes } from "../data";
import { RoutesClient } from "./routes-client";

export const metadata: Metadata = { title: "Routes" };

export default async function Page() {
  const ctx = await requireSchool(TRANSPORT);
  return (
    <PageBody>
      <RoutesClient {...await loadRoutes(ctx)} />
    </PageBody>
  );
}
