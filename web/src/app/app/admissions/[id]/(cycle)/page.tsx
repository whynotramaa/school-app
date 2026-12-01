import { PageBody } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadPipeline } from "../../data";
import { PipelineClient } from "./pipeline-client";

export default async function CyclePage({ params }: PageProps<"/app/admissions/[id]">) {
  const ctx = await requireSchool(RECORDS);
  return (
    <PageBody>
      <PipelineClient {...await loadPipeline(ctx, (await params).id)} />
    </PageBody>
  );
}
