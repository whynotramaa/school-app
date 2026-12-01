import { PageBody, PageHeader } from "@/components/kit/page";
import { RECORDS } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadStudent } from "./data";
import { StudentDetail } from "./student-detail";
import { StudentPanels } from "./panels";

export default async function StudentPage({ params, searchParams }: PageProps<"/app/students/[id]">) {
  const ctx = await requireSchool([...RECORDS, "teacher", "accountant"]);
  const { id } = await params;
  const { sibling } = await searchParams;
  const data = await loadStudent(ctx, id);
  const { student, enrollment, sectionLabel } = data;
  return (
    <>
      <PageHeader title={student.name} subtitle={[sectionLabel ?? "Not placed this year", enrollment?.rollNo && `Roll ${enrollment.rollNo}`, `Admission ${student.admissionNo}`].filter(Boolean).join(" · ")} back={{ href: "/app/students", label: "Students" }} />
      <PageBody>
        <StudentDetail {...data} justLinkedSibling={sibling === "1"}>
          <StudentPanels studentId={id} ctx={ctx} />
        </StudentDetail>
      </PageBody>
    </>
  );
}
