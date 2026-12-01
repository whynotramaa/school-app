import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadMerit } from "../../../data";
import { MeritClient } from "./merit-client";

export default async function MeritPage({ params }: PageProps<"/app/admissions/[id]/merit">) {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <MeritClient {...await loadMerit(ctx, (await params).id)} />
    </PageBody>
  );
}
