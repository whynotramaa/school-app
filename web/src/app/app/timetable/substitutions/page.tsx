import { PageBody } from "@/components/kit/page";
import { ACADEMIC } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadSubstitutions } from "../data";
import { SubstitutionsClient } from "./substitutions-client";

export default async function SubstitutionsPage({ searchParams }: PageProps<"/app/timetable/substitutions">) {
  const ctx = await requireYear(ACADEMIC);
  return (
    <PageBody narrow>
      <SubstitutionsClient {...await loadSubstitutions(ctx, await searchParams)} />
    </PageBody>
  );
}
