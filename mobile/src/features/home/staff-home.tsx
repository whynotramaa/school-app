import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { View } from "react-native";
import { STAGE_LABEL } from "@campus/core/admissions";
import { BS_MONTHS, formatBs, todayIso } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { Avatar, Banner, Bars, Button, Card, Columns, Divider, Empty, Enter, FactRow, Group, Icon, compactRupees, Money, Pill, Progress, Row, Section, SeeAll, Text, Tile, useColors } from "~/ui";

type Home = Output<"home.load">;
type With<K extends string> = Extract<Home, Record<K, unknown>>;

const pct = (now: number, before: number) => (before === 0 ? (now ? "New this month" : null) : `${now >= before ? "+" : ""}${Math.round(((now - before) / before) * 100)}% vs last month`);

const rs = compactRupees;

function Today({ title = "Today", pill, children }: { title?: string; pill?: string | null; children: ReactNode }) {
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Text v="title1" accessibilityRole="header">{title}</Text>
          <Pill tone="neutral" label={pill ?? "On duty"} />
        </View>
        <Text v="body3" color="textTertiary" numberOfLines={1}>{formatBs(todayIso())}</Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{Children.map(children, (child, i) => (isValidElement<{ tone?: number }>(child) ? cloneElement(child, { tone: i }) : child))}</View>
    </Card>
  );
}

function FactCard({ items }: { items: { label: string; value: number; onPress: () => void }[] }) {
  const rows = items.length === 4 ? [items.slice(0, 2), items.slice(2)] : [items];
  return (
    <Card>
      {rows.flatMap((r, i) => (i === 0 ? [<FactRow key="a" items={r} />] : [<Divider key="d" />, <FactRow key="b" items={r} />]))}
    </Card>
  );
}

export function StaffHome({ data }: { data: Home }) {
  if (!data.hasYear) {
    return (
      <Enter i={0}>
        <Banner tone="warning" title="No current academic year" action={<Button label="Set up years" size="sm" variant="secondary" onPress={() => go("/app/setup/years")} />}>
          Dashboards need a current year. Add one to see today's numbers.
        </Banner>
      </Enter>
    );
  }
  const owner = "owner" in data;
  return (
    <>
      {"owner" in data && <Owner d={data.owner} />}
      {"leadership" in data && <Leadership d={data.leadership} alone={!owner} at={owner ? 3 : 0} />}
      {"accountant" in data && <Accountant d={data.accountant} />}
      {"teacher" in data && <Teacher d={data.teacher} />}
      {"office" in data && <Office d={data.office} />}
      {"transport" in data && <Transport d={data.transport} />}
      {data.role === "driver" && <DriverCard />}
    </>
  );
}

function Owner({ d }: { d: With<"owner">["owner"] }) {
  const { roleLabel } = useSchool();
  const funnel = d.funnel.reduce((a, f) => a + f.n, 0);
  const current = d.trend.length ? d.trend[d.trend.length - 1].total : d.thisMonth;
  return (
    <>
      <Enter i={0}>
        <Today pill={roleLabel}>
          <Tile label="Collected this month" {...rs(d.thisMonth)} hint={pct(d.thisMonth, d.lastMonth)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile label="Outstanding dues" {...rs(d.outstanding)} onPress={() => go("/app/fees/dues")} />
          <Tile label="Active enrollment" value={d.enrolled.toLocaleString("en-IN")} unit="students" onPress={() => go("/app/students")} />
          <Tile label="Collected last month" {...rs(d.lastMonth)} onPress={() => go("/app/fees/reports?r=daybook")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section title="Collections" description="Last 6 months" action={<SeeAll label="Reports" onPress={() => go("/app/fees/reports")} />}>
          <Card style={{ gap: 24 }}>
            <View style={{ gap: 4 }}>
              <Text v="label2" color="textSecondary">This month</Text>
              <Money paisa={current} />
            </View>
            <Columns data={d.trend.slice(-6).map((t) => ({ label: BS_MONTHS[t.month - 1].slice(0, 3), value: t.total }))} format={formatPaisa} axis={(n) => compactRupees(n).value} />
          </Card>
        </Section>
      </Enter>
      <Enter i={2}>
        <Section title="Admissions funnel" action={<SeeAll label="Admissions" onPress={() => go("/app/admissions")} />}>
          <Card>
            {d.cycles === 0 || funnel === 0 ? <Empty module="academics" title={d.cycles === 0 ? "No open cycle" : "No applications yet"} body="Stage counts for open admission cycles appear here." /> : <Bars rows={d.funnel.map((f) => ({ label: STAGE_LABEL[f.stage], n: f.n }))} />}
          </Card>
        </Section>
      </Enter>
    </>
  );
}

function Leadership({ d, alone, at }: { d: With<"leadership">["leadership"]; alone: boolean; at: number }) {
  const { role, roleLabel } = useSchool();
  const leader = role === "owner" || role === "principal";
  const approvals = [
    { label: "Staff leave", value: d.staffLeave, onPress: () => go("/app/leave") },
    { label: "Student leave", value: d.studentLeave, onPress: () => go("/app/leave/students") },
    ...(leader ? [{ label: "Refunds", value: d.refunds, onPress: () => go("/app/fees/refunds") }] : []),
    { label: "To lock", value: d.toLock, onPress: () => go("/app/exams") },
  ];
  return (
    <>
      <Enter i={at}>
        <Today title={alone ? "Today" : "School today"} pill={alone ? roleLabel : undefined}>
          <Tile label="Attendance submitted" value={`${d.submitted}/${d.sectionTotal}`} unit="sections" onPress={() => go("/app/attendance/reports")} />
          <Tile label="Students present" value={d.presentPercent === null ? "-" : d.presentPercent} unit={d.presentPercent === null ? undefined : "%"} onPress={() => go("/app/attendance/reports")} />
          <Tile label="Staff absent" value={d.absentStaff.length} onPress={() => go("/app/attendance/staff")} />
          <Tile label="Substitutions" value={d.subs} onPress={() => go("/app/timetable/substitutions")} />
        </Today>
      </Enter>
      <Enter i={at + 1}>
        <Section title="Pending approvals">
          <FactCard items={approvals} />
        </Section>
      </Enter>
      <Enter i={at + 2}>
        <Section title="Recent incidents" description="Last 7 days">
          <FactCard
            items={[
              { label: "Infirmary", value: d.infirmary, onPress: () => go("/app/front-office/infirmary") },
              { label: "Gate passes", value: d.gate, onPress: () => go("/app/front-office/gate-passes") },
              { label: "Emergency", value: d.emergency, onPress: () => go("/app/notices") },
            ]}
          />
        </Section>
      </Enter>
      <Enter i={at + 3}>
        <Section title="Absent staff">
          <Group>
            {d.absentStaff.length === 0 ? <Row title="Everyone is in today" icon="check-circle" iconColor="success" last /> : d.absentStaff.map((s, i) => <Row key={s.id} title={s.name} leading={<Avatar name={s.name} size={36} />} onPress={() => go(`/app/staff/${s.id}`)} last={i === d.absentStaff.length - 1} />)}
          </Group>
        </Section>
      </Enter>
    </>
  );
}

function Accountant({ d }: { d: With<"accountant">["accountant"] }) {
  const { roleLabel } = useSchool();
  return (
    <>
      <Enter i={0}>
        <Today pill={roleLabel}>
          <Tile label="Collected today" {...rs(d.todayTotal)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile label="Billed this month" {...rs(d.billed)} onPress={() => go("/app/fees/invoices")} />
          <Tile label="Collected this month" {...rs(d.collected)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile label="Still to collect" {...rs(Math.max(0, d.billed - d.collected))} onPress={() => go("/app/fees/dues")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section title="Top dues" action={<SeeAll label="All dues" onPress={() => go("/app/fees/dues")} />}>
          <Group>
            {d.topDues.length === 0 ? <Row title="No outstanding dues" icon="check-circle" iconColor="success" last /> : d.topDues.map((r, i) => <Row key={r.studentId} title={r.student} subtitle={r.section} trailing={<Money paisa={r.outstanding} v="title3" prefixV="label3" />} onPress={() => go(`/app/students/${r.studentId}`)} last={i === d.topDues.length - 1} />)}
          </Group>
        </Section>
      </Enter>
    </>
  );
}

function Teacher({ d }: { d: With<"teacher">["teacher"] }) {
  const { roleLabel } = useSchool();
  const taken = d.sections.filter((s) => s.taken).length;
  return (
    <>
      <Enter i={0}>
        <Today pill={roleLabel}>
          <Tile label="Roll calls taken" value={`${taken}/${d.sections.length}`} unit="sections" onPress={() => go("/app/attendance")} />
          <Tile label="Homework due" value={d.homeworkDue} unit="this week" onPress={() => go("/app/homework")} />
          <Tile label="Unread messages" value={d.unread} onPress={() => go("/app/messages")} />
          <Tile label="Marks sheets open" value={d.sheets.length} onPress={() => go("/app/exams")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section title="My sections today">
          <Card padded={false} style={{ overflow: "hidden" }}>
            {d.sections.length > 0 && (
              <>
                <View style={{ padding: 20, gap: 12 }}>
                  <Text v="body3" color="textSecondary">{taken} of {d.sections.length} roll calls taken</Text>
                  <Progress value={taken} max={d.sections.length} label="Roll calls taken today" />
                </View>
                <Divider />
              </>
            )}
            {d.sections.length === 0 ? (
              <Row title="No sections assigned yet" subtitle="Ask the coordinator to assign your classes." icon="info" last />
            ) : (
              d.sections.map((s, i) => <Row key={s.id} title={s.label} trailing={s.taken ? <Pill status="submitted" label="Taken" /> : <Pill tone="warning" label="Take attendance" />} onPress={() => go(`/app/attendance?section=${s.id}`)} last={i === d.sections.length - 1} />)
            )}
          </Card>
        </Section>
      </Enter>
      <Enter i={2}>
        <Section title="Marks sheets to fill">
          <Group>
            {d.sheets.length === 0 ? <Row title="No marks sheets are open for your subjects" icon="check-circle" iconColor="success" last /> : d.sheets.map((s, i) => <Row key={`${s.id}${s.sectionId}`} title={`${s.subject}, ${s.section}`} subtitle={s.exam} onPress={() => go(`/app/exams/${s.examId}/marks/${s.id}?section=${s.sectionId}`)} last={i === d.sheets.length - 1} />)}
          </Group>
        </Section>
      </Enter>
    </>
  );
}

function Office({ d }: { d: With<"office">["office"] }) {
  const { roleLabel } = useSchool();
  return (
    <Enter i={0}>
      <Today pill={roleLabel}>
        <Tile label="Visitors today" value={d.visitors} onPress={() => go("/app/front-office")} />
        <Tile label="Gate passes today" value={d.gatePasses} onPress={() => go("/app/front-office/gate-passes")} />
        <Tile label="Open applications" value={d.openApplications} onPress={() => go("/app/admissions")} />
      </Today>
    </Enter>
  );
}

function Transport({ d }: { d: With<"transport">["transport"] }) {
  const { roleLabel } = useSchool();
  return (
    <Enter i={0}>
      <Today pill={roleLabel}>
        <Tile label="Active trips" value={d.active} onPress={() => go("/app/transport")} />
        <Tile label="Late trips today" value={d.late} onPress={() => go("/app/transport/reports")} />
      </Today>
    </Enter>
  );
}

function DriverCard() {
  return (
    <Enter i={0}>
      <Card style={{ gap: 20 }}>
        <View style={{ alignItems: "center", gap: 12, paddingVertical: 12 }}>
          <Icon name="bus" size={48} color="textTertiary" />
          <View style={{ gap: 8, alignItems: "center" }}>
            <Text v="title1" center>Today's trips</Text>
            <Text v="body3" color="textSecondary" center>Start a trip, mark boarding and share the bus location.</Text>
          </View>
        </View>
        <Button label="Open trips" size="lg" icon="route" onPress={() => go("/app/driver")} block />
      </Card>
    </Enter>
  );
}

function Ring() {
  const c = useColors();
  return <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: c.borderModerate }} />;
}

export function SetupSteps({ steps }: { steps: Home["steps"] }) {
  const done = steps.filter((s) => s.done).length;
  if (!steps.length || done === steps.length) return null;
  return (
    <Enter i={4}>
      <Section title="Get your school live" description={`${steps.length - done} of ${steps.length} steps left`}>
        <Card padded={false} style={{ overflow: "hidden" }}>
          <View style={{ padding: 20 }}>
            <Progress value={done} max={steps.length} label="Setup progress" />
          </View>
          <Divider />
          {steps.map((s, i) => (
            <Row key={s.title} title={s.title} subtitle={s.body} leading={s.done ? <Icon name="check-circle" size={20} color="success" /> : <Ring />} onPress={() => go(s.href)} last={i === steps.length - 1} />
          ))}
        </Card>
      </Section>
    </Enter>
  );
}
