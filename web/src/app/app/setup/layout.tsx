import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { requireSchool } from "@/server/context";
import { ACADEMIC } from "@campus/core/roles";

const TABS = [
  { href: "/app/setup", label: "Profile", exact: true },
  { href: "/app/setup/years", label: "Years and terms" },
  { href: "/app/setup/calendar", label: "Calendar" },
  { href: "/app/setup/structure", label: "Grades and sections" },
  { href: "/app/setup/subjects", label: "Subjects" },
  { href: "/app/setup/schedule", label: "Bell schedule" },
  { href: "/app/setup/more", label: "Rooms, houses and rules" },
];

export default async function SetupLayout({ children }: LayoutProps<"/app/setup">) {
  await requireSchool([...ACADEMIC, "office"]);
  return (
    <>
      <PageHeader title="School setup" subtitle="The foundations every other part of Campus reads from." tabs={<SubNav items={TABS} />} />
      {children}
    </>
  );
}
