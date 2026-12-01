import { redirect } from "next/navigation";
import { PageBody } from "@/components/kit/page";
import { ACADEMIC, TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadExamSetup } from "../../data";
import { SetupClient } from "./setup-client";

export default async function ExamSetupPage({ params }: PageProps<"/app/exams/[id]">) {
  const { id } = await params;
  const ctx = await requireYear(TEACHING);
  if (!ACADEMIC.includes(ctx.role)) redirect(`/app/exams/${id}/marks`);
  return (
    <PageBody>
      <SetupClient {...await loadExamSetup(ctx, id)} />
    </PageBody>
  );
}
