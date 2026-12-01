import { PageHeader } from "@/components/kit/page";
import { SubNav } from "@/components/kit/sub-nav";
import { CLASSWORK } from "@campus/core/roles";
import { requireSchool } from "@/server/context";

const TABS = [
  { href: "/app/messages", label: "Parent messages", exact: true },
  { href: "/app/messages/ptm", label: "Parent-teacher meetings" },
];

export default async function MessagesLayout({ children }: LayoutProps<"/app/messages">) {
  const ctx = await requireSchool([...CLASSWORK, "office"]);
  const office = ctx.role === "office";
  return (
    <>
      <PageHeader
        title={office ? "Parent-teacher meetings" : "Messages"}
        subtitle={office ? "Book guardians into teacher meeting slots." : "Questions, meeting requests and concerns from parents."}
        tabs={office ? undefined : <SubNav items={TABS} />}
      />
      {children}
    </>
  );
}
