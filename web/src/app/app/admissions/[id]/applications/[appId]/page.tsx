import { PageBody, PageHeader } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadApplication } from "../../../data";
import { ApplicationDetail } from "./application-detail";

export default async function ApplicationPage({ params }: PageProps<"/app/admissions/[id]/applications/[appId]">) {
  const ctx = await requireYear(RECORDS);
  const { id, appId } = await params;
  const { cycleName, ...data } = await loadApplication(ctx, id, appId);
  return (
    <>
      <PageHeader title={data.app.studentName} subtitle={`Application ${data.app.number} · ${cycleName}`} back={{ href: `/app/admissions/${id}`, label: cycleName }} />
      <PageBody>
        <ApplicationDetail {...data} />
      </PageBody>
    </>
  );
}
