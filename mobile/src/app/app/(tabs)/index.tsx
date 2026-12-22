import type { ReactNode } from "react";
import { todayIso, weekday } from "@campus/core/bs";
import { ProfileButton } from "~/features/account/profile-button";
import { longDate, WEEKDAYS } from "~/features/day/clock";
import { StaffHome, SetupSteps } from "~/features/home/staff-home";
import { StudentHome } from "~/features/student/home";
import { useCan, useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { CircleButton, Page, PageTitle } from "~/ui";

export default function Home() {
  const { role } = useSchool();
  return role === "student" ? <Student /> : <Staff />;
}

function Bar({ about, action }: { about?: string | null; action?: ReactNode }) {
  const today = todayIso();
  return (
    <PageTitle
      title={WEEKDAYS[weekday(today)]}
      label={[longDate(today), about].filter(Boolean).join(" · ")}
      right={
        <>
          {action}
          <ProfileButton />
        </>
      }
    />
  );
}

function Staff() {
  const can = useCan();
  const { roleLabel } = useSchool();
  const q = useLoad("home.load");
  const search = can("students.list") || can("staff.list");
  return (
    <Page q={q} tab top={<Bar about={roleLabel} action={search ? <CircleButton icon="search" label="Search students and staff" onPress={() => go("/app/search")} /> : undefined} />}>
      {(d) => (
        <>
          <StaffHome data={d} />
          <SetupSteps steps={d.steps} />
        </>
      )}
    </Page>
  );
}

function Student() {
  const q = useLoad("my.home");
  return (
    <Page q={q} tab top={<Bar about={q.data?.student.section} action={<CircleButton icon="idcard" label="Show my ID card" onPress={() => go("/app/my/id-card")} />} />}>
      {(d) => <StudentHome d={d} />}
    </Page>
  );
}
