import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { LEADERS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadStaffMember } from "../data";
import { StaffDetail } from "./staff-detail";

export const metadata: Metadata = { title: "Staff member" };

export default async function StaffMemberPage({ params }: PageProps<"/app/staff/[id]">) {
  const ctx = await requireSchool([...LEADERS, "office"]);
  const data = await loadStaffMember(ctx, (await params).id);
  return (
    <>
      <PageHeader title={data.person.name} subtitle={data.person.designation ?? "Staff"} back={{ href: "/app/staff", label: "Staff" }} />
      <PageBody>
        <StaffDetail {...data} />
      </PageBody>
    </>
  );
}
