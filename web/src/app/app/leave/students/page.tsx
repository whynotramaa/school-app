import type { Metadata } from "next";
import { PageBody } from "@/components/kit/page";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadStudentLeave } from "../data";
import { StudentLeaveClient } from "./student-leave-client";

export const metadata: Metadata = { title: "Student leave" };

export default async function StudentLeavePage() {
  const ctx = await requireYear([...TEACHING, "office"]);
  return (
    <PageBody>
      <StudentLeaveClient {...await loadStudentLeave(ctx)} />
    </PageBody>
  );
}
