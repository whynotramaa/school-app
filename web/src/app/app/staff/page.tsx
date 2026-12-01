import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/kit/page";
import { LEADERS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadStaffList } from "./data";
import { StaffClient } from "./staff-client";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const ctx = await requireSchool([...LEADERS, "office"]);
  const data = await loadStaffList(ctx);
  return (
    <>
      <PageHeader title="Staff" subtitle={`${data.rows.filter((r) => r.status !== "left").length} people · ${data.rows.filter((r) => r.access === "member").length} can sign in`} />
      <PageBody>
        <StaffClient {...data} />
      </PageBody>
    </>
  );
}
