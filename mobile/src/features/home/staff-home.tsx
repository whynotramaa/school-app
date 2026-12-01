import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { View } from "react-native";
import { STAGE_LABEL } from "@campus/core/admissions";
import { BS_MONTHS, formatBs, todayIso } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import type { Output } from "~/lib/rpc";
import { Art, Avatar, Banner, Bars, Button, Card, Columns, Divider, Empty, Enter, FactRow, Group, Halftone, Icon, compactRupees, Money, Pill, Progress, Row, Section, SeeAll, Spot, Text, Tile, useColors } from "~/ui";

type Home = Output<"home.load">;
type With<K extends string> = Extract<Home, Record<K, unknown>>;

const pct = (now: number, before: number) => (before === 0 ? (now ? "New this month" : null) : `${now >= before ? "+" : ""}${Math.round(((now - before) / before) * 100)}% vs last month`);

const rs = compactRupees;

export function daypart() {
  const h = new Date().getHours();
  return { art: h < 17 ? "sun" : "moon" };
}

function Today({ title = "Today", pill, children }: { title?: string; pill?: string | null; children: ReactNode }) {
  const c = useColors();
  const part = daypart();
  return (
    <Card style={{ overflow: "hidden" }}>
      <Halftone color={c.brand} width={200} height={150} opacity={0.35} />
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <Text v="title1" accessibilityRole="header">{title}</Text>
            <Pill tone="neutral" label={pill ?? "On duty"} />
          </View>
          <Text v="body3" color="textTertiary" numberOfLines={1}>{formatBs(todayIso())}</Text>
        </View>
        <Art name={part.art} size={64} pop />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{Children.map(children, (child, i) => (isValidElement<{ tone?: number }>(child) ? cloneElement(child, { tone: i }) : child))}</View>
    </Card>
  );
}

function FactCard({ items, shade }: { items: { label: string; value: number; onPress: () => void; art?: string }[]; shade?: "tl" | "tr" }) {
  const c = useColors();
  const rows = items.length === 4 ? [items.slice(0, 2), items.slice(2)] : [items];
  return (
    <Card style={{ overflow: "hidden" }}>
      {shade ? <Halftone color={c.brand} from={shade} width={150} height={100} opacity={0.25} /> : null}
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
  const c = useColors();
  const funnel = d.funnel.reduce((a, f) => a + f.n, 0);
  const current = d.trend.length ? d.trend[d.trend.length - 1].total : d.thisMonth;
  return (
    <>
      <Enter i={0}>
        <Today pill={roleLabel}>
          <Tile art="wallet" label="Collected this month" {...rs(d.thisMonth)} hint={pct(d.thisMonth, d.lastMonth)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile art="trend" label="Outstanding dues" {...rs(d.outstanding)} onPress={() => go("/app/fees/dues")} />
          <Tile art="users" label="Active enrollment" value={d.enrolled.toLocaleString("en-IN")} unit="students" onPress={() => go("/app/students")} />
          <Tile art="chart" label="Collected last month" {...rs(d.lastMonth)} onPress={() => go("/app/fees/reports?r=daybook")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section art="wallet" title="Collections" description="Last 6 months" action={<SeeAll label="Reports" onPress={() => go("/app/fees/reports")} />}>
          <Card style={{ gap: 24, overflow: "hidden" }}>
            <Halftone color={c.brand} from="tr" width={160} height={90} opacity={0.3} />
            <View style={{ gap: 4 }}>
              <Text v="label2" color="textSecondary">This month</Text>
              <Money paisa={current} />
            </View>
            <Columns data={d.trend.slice(-6).map((t) => ({ label: BS_MONTHS[t.month - 1].slice(0, 3), value: t.total }))} format={formatPaisa} axis={(n) => compactRupees(n).value} />
          </Card>
        </Section>
      </Enter>
      <Enter i={2}>
        <Section art="door" title="Admissions funnel" action={<SeeAll label="Admissions" onPress={() => go("/app/admissions")} />}>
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
    { art: "leaf", label: "Staff leave", value: d.staffLeave, onPress: () => go("/app/leave") },
    { art: "clock", label: "Student leave", value: d.studentLeave, onPress: () => go("/app/leave/students") },
    ...(leader ? [{ art: "wallet", label: "Refunds", value: d.refunds, onPress: () => go("/app/fees/refunds") }] : []),
    { art: "lock", label: "To lock", value: d.toLock, onPress: () => go("/app/exams") },
  ];
  return (
    <>
      <Enter i={at}>
        <Today title={alone ? "Today" : "School today"} pill={alone ? roleLabel : undefined}>
          <Tile art="clipboard" label="Attendance submitted" value={`${d.submitted}/${d.sectionTotal}`} unit="sections" onPress={() => go("/app/attendance/reports")} />
          <Tile art="check-circle" label="Students present" value={d.presentPercent === null ? "-" : d.presentPercent} unit={d.presentPercent === null ? undefined : "%"} onPress={() => go("/app/attendance/reports")} />
          <Tile art="user" label="Staff absent" value={d.absentStaff.length} onPress={() => go("/app/attendance/staff")} />
          <Tile art="grid" label="Substitutions" value={d.subs} onPress={() => go("/app/timetable/substitutions")} />
        </Today>
      </Enter>
      <Enter i={at + 1}>
        <Section art="check-circle" title="Pending approvals">
          <FactCard items={approvals} shade="tl" />
        </Section>
      </Enter>
      <Enter i={at + 2}>
        <Section art="shield" title="Recent incidents" description="Last 7 days">
          <FactCard
            items={[
              { art: "kit", label: "Infirmary", value: d.infirmary, onPress: () => go("/app/front-office/infirmary") },
              { art: "door", label: "Gate passes", value: d.gate, onPress: () => go("/app/front-office/gate-passes") },
              { art: "siren", label: "Emergency", value: d.emergency, onPress: () => go("/app/notices") },
            ]}
          />
        </Section>
      </Enter>
      <Enter i={at + 3}>
        <Section art="users" title="Absent staff">
          {d.absentStaff.length === 0 ? (
            <Card style={{ alignItems: "center", gap: 8 }}>
              <Spot name="check-circle" size={64} />
              <Text v="title3" center>Everyone is in today</Text>
            </Card>
          ) : (
            <Group>
              {d.absentStaff.map((s, i) => <Row key={s.id} title={s.name} leading={<Avatar name={s.name} gender={s.gender} size={36} />} onPress={() => go(`/app/staff/${s.id}`)} last={i === d.absentStaff.length - 1} />)}
            </Group>
          )}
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
          <Tile art="wallet" label="Collected today" {...rs(d.todayTotal)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile art="file" label="Billed this month" {...rs(d.billed)} onPress={() => go("/app/fees/invoices")} />
          <Tile art="chart" label="Collected this month" {...rs(d.collected)} onPress={() => go("/app/fees/reports?r=daybook")} />
          <Tile art="trend" label="Still to collect" {...rs(Math.max(0, d.billed - d.collected))} onPress={() => go("/app/fees/dues")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section art="wallet" title="Top dues" action={<SeeAll label="All dues" onPress={() => go("/app/fees/dues")} />}>
          <Group>
            {d.topDues.length === 0 ? <Row title="No outstanding dues" icon="check-circle" iconColor="success" last /> : d.topDues.map((r, i) => <Row key={r.studentId} leading={<Avatar name={r.student} gender={r.gender} size={36} />} title={r.student} subtitle={r.section} trailing={<Money paisa={r.outstanding} v="title3" prefixV="label3" />} onPress={() => go(`/app/students/${r.studentId}`)} last={i === d.topDues.length - 1} />)}
          </Group>
        </Section>
      </Enter>
    </>
  );
}

function Teacher({ d }: { d: With<"teacher">["teacher"] }) {
  const { roleLabel } = useSchool();
  const c = useColors();
  const taken = d.sections.filter((s) => s.taken).length;
  return (
    <>
      <Enter i={0}>
        <Today pill={roleLabel}>
          <Tile art="clipboard" label="Roll calls taken" value={`${taken}/${d.sections.length}`} unit="sections" onPress={() => go("/app/attendance")} />
          <Tile art="book" label="Homework due" value={d.homeworkDue} unit="this week" onPress={() => go("/app/homework")} />
          <Tile art="message" label="Unread messages" value={d.unread} onPress={() => go("/app/messages")} />
          <Tile art="file" label="Marks sheets open" value={d.sheets.length} onPress={() => go("/app/exams")} />
        </Today>
      </Enter>
      <Enter i={1}>
        <Section art="clipboard" title="My sections today">
          <Card padded={false} style={{ overflow: "hidden" }}>
            <Halftone color={c.brand} from="tr" width={150} height={90} opacity={0.3} />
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
        <Section art="file" title="Marks sheets to fill">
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
        <Tile art="users" label="Visitors today" value={d.visitors} onPress={() => go("/app/front-office")} />
        <Tile art="shield" label="Gate passes today" value={d.gatePasses} onPress={() => go("/app/front-office/gate-passes")} />
        <Tile art="door" label="Open applications" value={d.openApplications} onPress={() => go("/app/admissions")} />
      </Today>
    </Enter>
  );
}

function Transport({ d }: { d: With<"transport">["transport"] }) {
  const { roleLabel } = useSchool();
  return (
    <Enter i={0}>
      <Today pill={roleLabel}>
        <Tile art="bus" label="Active trips" value={d.active} onPress={() => go("/app/transport")} />
        <Tile art="clock" label="Late trips today" value={d.late} onPress={() => go("/app/transport/reports")} />
      </Today>
    </Enter>
  );
}

function DriverCard() {
  return (
    <Enter i={0}>
      <Card style={{ gap: 20 }}>
        <View style={{ alignItems: "center", gap: 12 }}>
          <Spot name="bus" size={96} />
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
  const c = useColors();
  const done = steps.filter((s) => s.done).length;
  if (!steps.length || done === steps.length) return null;
  return (
    <Enter i={4}>
      <Section art="settings" title="Get your school live" description={`${steps.length - done} of ${steps.length} steps left`}>
        <Card padded={false} style={{ overflow: "hidden" }}>
          <Halftone color={c.brand} from="tr" width={150} height={80} opacity={0.3} />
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
