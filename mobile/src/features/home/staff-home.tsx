import type { ReactNode } from "react";
import { View } from "react-native";
import { STAGE_LABEL } from "@campus/core/admissions";
import { BS_MONTHS, todayBs } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { DayCard } from "~/features/day/day-card";
import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { Avatar, Banner, Bars, Button, Card, Columns, compactRupees, Divider, Enter, FactRow, Group, Icon, Money, moneyParts, ProgressBar, Row, Section, SeeAll, Text, useColors, useHues, type HueName } from "~/ui";

type Home = Output<"home.load">;
type With<K extends string> = Extract<Home, Record<K, unknown>>;
type Entry = { key: string; icon: string; title: string; subtitle?: string; value?: string; href: string };

const SHORT_LIST = 5;
const month = () => BS_MONTHS[todayBs().month - 1];
const short = (paisa: number) => `${moneyParts(paisa).prefix} ${compactRupees(paisa).value}`;

function Entries({ rows, none }: { rows: Entry[]; none?: string }) {
  if (!rows.length) return none ? <Group><Row icon="check-circle" iconColor="success" title={none} last /></Group> : null;
  return (
    <Group>
      {rows.map((r, i) => <Row key={r.key} icon={r.icon} title={r.title} subtitle={r.subtitle} value={r.value} onPress={() => go(r.href)} last={i === rows.length - 1} />)}
    </Group>
  );
}

function Lead({ label, hue, value, aside, children }: { label: string; hue: HueName; value: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  return (
    <Card padded={false} style={{ overflow: "hidden" }}>
      <View style={{ gap: 4, padding: 20, backgroundColor: useHues()[hue].tint }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Text v="label2" color="textSecondary" accessibilityRole="header">{label}</Text>
          {aside}
        </View>
        {value}
      </View>
      {children ? <View style={{ gap: 20, padding: 20 }}>{children}</View> : null}
    </Card>
  );
}

export function StaffHome({ data }: { data: Home }) {
  if (!data.hasYear) {
    return (
      <Banner tone="warning" title="No current academic year" action={<Button label="Set up years" size="sm" variant="secondary" onPress={() => go("/app/setup/years")} />}>
        Attendance, fees and timetables all hang off the current year. Add one to begin.
      </Banner>
    );
  }
  return (
    <>
      {"owner" in data && <Collections d={data.owner} />}
      {"leadership" in data && <Leadership d={data.leadership} at={"owner" in data ? 1 : 0} />}
      {"owner" in data && <Funnel d={data.owner} />}
      {"accountant" in data && <Accountant d={data.accountant} />}
      {"teacher" in data && <Teacher d={data.teacher} />}
      {"office" in data && <Office d={data.office} />}
      {"transport" in data && <Transport d={data.transport} />}
      {data.role === "driver" && <Driver />}
    </>
  );
}

function Collections({ d }: { d: With<"owner">["owner"] }) {
  return (
    <Enter i={0}>
      <Lead hue="mint" label={`Collected in ${month()}`} value={<Money paisa={d.thisMonth} />} aside={<SeeAll label="Daybook" onPress={() => go("/app/fees/reports?r=daybook")} />}>
        <Columns data={d.trend.slice(-6).map((t) => ({ label: BS_MONTHS[t.month - 1].slice(0, 3), value: t.total }))} format={formatPaisa} axis={(n) => compactRupees(n).value} />
        <Divider />
        <FactRow
          items={[
            { label: "Outstanding dues", value: short(d.outstanding), onPress: () => go("/app/fees/dues") },
            { label: "Students enrolled", value: d.enrolled.toLocaleString("en-IN"), onPress: () => go("/app/students") },
          ]}
        />
      </Lead>
    </Enter>
  );
}

function Funnel({ d }: { d: With<"owner">["owner"] }) {
  if (!d.cycles || !d.funnel.some((f) => f.n)) return null;
  return (
    <Enter i={5}>
      <Section title="Admissions" action={<SeeAll onPress={() => go("/app/admissions")} />}>
        <Card>
          <Bars rows={d.funnel.map((f) => ({ label: STAGE_LABEL[f.stage], n: f.n }))} />
        </Card>
      </Section>
    </Enter>
  );
}

function Leadership({ d, at }: { d: With<"leadership">["leadership"]; at: number }) {
  const { role } = useSchool();
  const signsRefunds = role === "owner" || role === "principal";
  const waiting = [
    { key: "staff", icon: "leaf", title: "Staff leave", n: d.staffLeave, href: "/app/leave" },
    { key: "student", icon: "away", title: "Student leave", n: d.studentLeave, href: "/app/leave/students" },
    { key: "refunds", icon: "refund", title: "Refunds", n: signsRefunds ? d.refunds : 0, href: "/app/fees/refunds" },
    { key: "marks", icon: "lock", title: "Marks to lock", n: d.toLock, href: "/app/exams" },
  ].filter((x) => x.n > 0);
  const incidents = [
    { key: "emergency", icon: "alert", title: "Emergency notices", n: d.emergency, href: "/app/notices" },
    { key: "infirmary", icon: "infirmary", title: "Infirmary visits", n: d.infirmary, href: "/app/front-office/infirmary" },
    { key: "gate", icon: "exit", title: "Gate passes", n: d.gate, href: "/app/front-office/gate-passes" },
  ].filter((x) => x.n > 0);
  const away = d.absentStaff.slice(0, SHORT_LIST);
  const rows = (list: typeof waiting) => list.map(({ n, ...x }) => ({ ...x, value: String(n) }));
  return (
    <>
      <Enter i={at}>
        <Lead hue="lilac" label="Roll calls today" value={<Text v="headline2" num>{d.submitted} of {d.sectionTotal} in</Text>} aside={<SeeAll label="Reports" onPress={() => go("/app/attendance/reports")} />}>
          <ProgressBar value={d.submitted} max={d.sectionTotal} label="Roll calls submitted today" />
          <Divider />
          <FactRow
            items={[
              { label: "Present", value: d.presentPercent === null ? "-" : `${d.presentPercent}%`, onPress: () => go("/app/attendance/reports") },
              { label: "Staff absent", value: d.absentStaff.length, onPress: () => go("/app/attendance/staff") },
              { label: "Substitutions", value: d.subs, onPress: () => go("/app/timetable/substitutions") },
            ]}
          />
        </Lead>
      </Enter>
      <Enter i={at + 1}>
        <Section title="Waiting for you">
          <Entries rows={rows(waiting)} none="Nothing is waiting" />
        </Section>
      </Enter>
      {away.length > 0 && (
        <Enter i={at + 2}>
          <Section title="Staff away today" action={d.absentStaff.length > SHORT_LIST ? <SeeAll label={`All ${d.absentStaff.length}`} onPress={() => go("/app/attendance/staff")} /> : undefined}>
            <Group>
              {away.map((s, i) => <Row key={s.id} title={s.name} leading={<Avatar name={s.name} gender={s.gender} size={36} />} onPress={() => go(`/app/staff/${s.id}`)} last={i === away.length - 1} />)}
            </Group>
          </Section>
        </Enter>
      )}
      {incidents.length > 0 && (
        <Enter i={at + 3}>
          <Section title="Last 7 days">
            <Entries rows={rows(incidents)} />
          </Section>
        </Enter>
      )}
    </>
  );
}

function Accountant({ d }: { d: With<"accountant">["accountant"] }) {
  return (
    <>
      <Enter i={0}>
        <Lead hue="mint" label={`Collected in ${month()}`} value={<Money paisa={d.collected} />} aside={<SeeAll label="Daybook" onPress={() => go("/app/fees/reports?r=daybook")} />}>
          <ProgressBar value={d.collected} max={d.billed} label="Collected of billed this month" caption={`of ${short(d.billed)} billed`} />
          <Divider />
          <FactRow
            items={[
              { label: "Collected today", value: short(d.todayTotal), onPress: () => go("/app/fees/reports?r=daybook") },
              { label: "Still to collect", value: short(Math.max(0, d.billed - d.collected)), onPress: () => go("/app/fees/dues") },
            ]}
          />
        </Lead>
      </Enter>
      <Enter i={1}>
        <Section title="Largest dues" action={<SeeAll onPress={() => go("/app/fees/dues")} />}>
          <Group>
            {d.topDues.length === 0 ? <Row title="No outstanding dues" icon="check-circle" iconColor="success" last /> : d.topDues.map((r, i) => <Row key={r.studentId} leading={<Avatar name={r.student} gender={r.gender} size={36} />} title={r.student} subtitle={r.section} paisa={r.outstanding} chevron={false} onPress={() => go(`/app/students/${r.studentId}`)} last={i === d.topDues.length - 1} />)}
          </Group>
        </Section>
      </Enter>
    </>
  );
}

function Teacher({ d }: { d: With<"teacher">["teacher"] }) {
  const c = useColors();
  const taken = d.sections.filter((s) => s.taken).length;
  const order = (id: string) => {
    const at = d.day?.classes.findIndex((k) => k.sectionId === id) ?? -1;
    return at < 0 ? d.sections.length + 99 : at;
  };
  const sections = [...d.sections].sort((a, b) => Number(a.taken) - Number(b.taken) || order(a.id) - order(b.id));
  return (
    <>
      <Enter i={0}>
        <DayCard day={d.day} voice="teacher" />
      </Enter>
      <Enter i={1}>
        <Section title="Roll calls" action={d.sections.length ? <Text v="label2" color="textSecondary" num>{taken} of {d.sections.length} taken</Text> : undefined}>
          <Group>
            {sections.length === 0 ? (
              <Row title="No sections yet" subtitle="Ask the coordinator to assign your classes." icon="info" last />
            ) : (
              sections.map((s, i) => (
                <Row
                  key={s.id}
                  leading={s.taken ? <Icon name="check-circle" size={22} color="success" /> : <View style={{ width: 20, height: 20, margin: 1, borderRadius: 10, borderWidth: 1.5, borderColor: c.borderIntense }} />}
                  title={s.label}
                  accessibilityLabel={`${s.label}, ${s.taken ? "taken" : "not taken yet"}`}
                  onPress={() => go(`/app/attendance?section=${s.id}`)}
                  last={i === sections.length - 1}
                />
              ))
            )}
          </Group>
        </Section>
      </Enter>
      {d.sheets.length > 0 && (
        <Enter i={2}>
          <Section title="Marks to enter">
            <Entries rows={d.sheets.map((s) => ({ key: `${s.id}${s.sectionId}`, icon: "file", title: `${s.subject}, ${s.section}`, subtitle: s.exam, href: `/app/exams/${s.examId}/marks/${s.id}?section=${s.sectionId}` }))} />
          </Section>
        </Enter>
      )}
      <Enter i={3}>
        <Section title="This week">
          <Entries
            rows={[
              { key: "homework", icon: "book", title: "Homework falling due", value: String(d.homeworkDue), href: "/app/homework" },
              { key: "messages", icon: "message", title: "Unread messages", value: String(d.unread), href: "/app/messages" },
            ]}
          />
        </Section>
      </Enter>
    </>
  );
}

function Office({ d }: { d: With<"office">["office"] }) {
  return (
    <Enter i={0}>
      <Section title="At the desk today">
        <Entries
          rows={[
            { key: "visitors", icon: "users", title: "Visitors", value: String(d.visitors), href: "/app/front-office" },
            { key: "gate", icon: "exit", title: "Gate passes", value: String(d.gatePasses), href: "/app/front-office/gate-passes" },
            { key: "applications", icon: "door", title: "Open applications", value: String(d.openApplications), href: "/app/admissions" },
          ]}
        />
      </Section>
    </Enter>
  );
}

function Transport({ d }: { d: With<"transport">["transport"] }) {
  return (
    <Enter i={0}>
      <Lead hue="sky" label="On the road now" value={<Text v="headline2" num>{d.active ? `${d.active} ${d.active === 1 ? "trip" : "trips"}` : "All parked"}</Text>}>
        <Text v="body2" color={d.late ? "warningText" : "textSecondary"}>{d.late ? `${d.late} running late today` : "No trip has run late today"}</Text>
        <Button label="Open live map" icon="route" variant="secondary" onPress={() => go("/app/transport")} block />
      </Lead>
    </Enter>
  );
}

function Driver() {
  return (
    <Enter i={0}>
      <Lead hue="sky" label="Your trips" value={<Text v="headline3">Ready when you are</Text>}>
        <Text v="body2" color="textSecondary">Start a trip to share the bus location and mark who boards.</Text>
        <Button label="Open trips" size="lg" icon="route" onPress={() => go("/app/driver")} block />
      </Lead>
    </Enter>
  );
}

export function SetupSteps({ steps }: { steps: Home["steps"] }) {
  const left = steps.filter((s) => !s.done);
  if (!left.length) return null;
  return (
    <Enter i={5}>
      <Section title="Finish setting up" action={<Text v="label2" color="textSecondary" num>{steps.length - left.length} of {steps.length} done</Text>}>
        <Group>
          {left.map((s, i) => <Row key={s.title} title={s.title} subtitle={s.body} onPress={() => go(s.href)} last={i === left.length - 1} />)}
        </Group>
      </Section>
    </Enter>
  );
}
