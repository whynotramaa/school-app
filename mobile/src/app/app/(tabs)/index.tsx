import type { ReactNode } from "react";
import { StaffHome, SetupSteps } from "~/features/home/staff-home";
import { StudentHome } from "~/features/student/home";
import { useCan, useSchool } from "~/lib/account";
import { useLoad } from "~/lib/query";
import { ProfileButton } from "~/features/account/profile-button";
import { CircleButton, Page, Text, TopBar } from "~/ui";
import { serif } from "~/ui/theme";
import { go } from "~/lib/navigation";

export default function Home() {
  const { role } = useSchool();
  return role === "student" ? <Student /> : <Staff />;
}

function Bar({ extra }: { extra?: ReactNode }) {
  const { user, school } = useSchool();
  return (
    <TopBar
      label={school.name}
      title={<>Hello, <Text v="title1" style={serif}>{user.name.split(" ")[0] || "there"}</Text></>}
      right={
        <>
          {extra}
          <ProfileButton />
        </>
      }
    />
  );
}

function Staff() {
  const can = useCan();
  const q = useLoad("home.load");
  const search = can("students.list") || can("staff.list");
  return (
    <Page q={q} tab top={<Bar extra={search ? <CircleButton icon="search" label="Search students and staff" onPress={() => go("/app/search")} /> : undefined} />}>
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
    <Page q={q} tab top={<Bar />}>
      {(d) => <StudentHome d={d} />}
    </Page>
  );
}
