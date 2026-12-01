import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TRANSPORT } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadRoute } from "../../data";
import { RouteDetail } from "./route-detail";

export const metadata: Metadata = { title: "Route" };

export default async function Page({ params }: PageProps<"/app/transport/routes/[id]">) {
  const ctx = await requireSchool(TRANSPORT);
  return (
    <PageBody>
      <RouteDetail {...await loadRoute(ctx, (await params).id)} />
    </PageBody>
  );
}
