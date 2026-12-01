import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { CLASSWORK } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

const TABS = [
  { href: "/app/homework", label: "Homework", exact: true },
  { href: "/app/homework/diary", label: "Class diary" },
];

export default async function HomeworkLayout({ children }: LayoutProps<"/app/homework">) {
  await requireSchool(CLASSWORK);
  return (
    <>
      <PageHeader title="Homework" subtitle="Set work, write the daily diary and see which parents have read it." tabs={<SubNav items={TABS} />} />
      {children}
    </>
  );
}
