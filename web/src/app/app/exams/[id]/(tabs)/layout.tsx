import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { StatusPill } from "@/campus";
import { formatBs } from "@campus/core/bs";
import { STATUS_LABEL, STATUS_PILL } from "@campus/core/exams";
import { TEACHING } from "@campus/core/roles";
import { requireYear } from "@/server/context";
import { loadExamHeader } from "../../data";

export default async function ExamLayout({ children, params }: LayoutProps<"/app/exams/[id]">) {
  const { id } = await params;
  const ctx = await requireYear(TEACHING);
  const exam = await loadExamHeader(ctx, id);
  const base = `/app/exams/${id}`;
  const tabs = [
    ...(exam.canSetup ? [{ href: base, label: "Setup", exact: true }] : []),
    { href: `${base}/marks`, label: "Marks entry" },
    { href: `${base}/ledger`, label: "Ledger" },
    { href: `${base}/report-cards`, label: "Report cards" },
  ];
  return (
    <>
      <PageHeader
        title={exam.name}
        subtitle={[exam.term, exam.startsOn && `${formatBs(exam.startsOn, "short")}${exam.endsOn ? ` to ${formatBs(exam.endsOn, "short")}` : ""}`].filter(Boolean).join(" · ") || undefined}
        back={{ href: "/app/exams", label: "Exams" }}
        actions={<StatusPill status={STATUS_PILL[exam.status]}>{STATUS_LABEL[exam.status]}</StatusPill>}
        tabs={<SubNav items={tabs} />}
      />
      {children}
    </>
  );
}
