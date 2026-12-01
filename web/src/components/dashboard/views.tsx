import Link from "next/link";
import { EmptyState, ListRow, StatusPill } from "@/campus";
import { Section } from "@/components/kit/page";
import { STAGE_LABEL } from "@campus/core/admissions";
import { formatPaisa } from "@campus/core/money";
import type { Ctx } from "@/server/context";
import { accountantHome, leadershipHome, officeHome, ownerHome, teacherHome, transportHome } from "@/server/dashboard";
import { Bars, LinkTile, Panel, TileGrid, TrendChart } from "./parts";

function delta(now: number, before: number) {
  if (before === 0) return now === 0 ? {} : { delta: "New this month", deltaTone: "up" as const };
  const pct = Math.round(((now - before) / before) * 100);
  return { delta: `${pct > 0 ? "+" : ""}${pct}% vs last month`, deltaTone: pct >= 0 ? ("up" as const) : ("down" as const) };
}

export async function OwnerView({ ctx }: { ctx: Ctx }) {
  const d = await ownerHome(ctx);
  const funnelTotal = d.funnel.reduce((a, f) => a + f.n, 0);
  return (
    <>
      <TileGrid>
        <LinkTile href="/app/fees/reports?r=daybook" label="Collected this month" value={formatPaisa(d.thisMonth)} module="fees" {...delta(d.thisMonth, d.lastMonth)} />
        <LinkTile href="/app/fees/dues" label="Outstanding dues" value={formatPaisa(d.outstanding)} module="fees" />
        <LinkTile href="/app/students" label="Active enrollment" value={d.enrolled.toLocaleString("en-IN")} module="academics" />
        <LinkTile href="/app/fees/reports?r=daybook" label="Collected last month" value={formatPaisa(d.lastMonth)} module="fees" />
      </TileGrid>
      <div className="mb-12 grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <Panel title="Collections, last 12 months" href="/app/fees/reports" linkLabel="Fee reports">
            <TrendChart data={d.trend} />
          </Panel>
        </div>
        <div className="xl:col-span-2">
          <Panel title="Admissions funnel" href="/app/admissions" linkLabel="Admissions">
            {d.cycles === 0 || funnelTotal === 0 ? (
              <EmptyState module="academics" title={d.cycles === 0 ? "No open cycle" : "No applications yet"} body="Stage counts for open admission cycles appear here." />
            ) : (
              <Bars rows={d.funnel.map((f) => ({ label: STAGE_LABEL[f.stage], n: f.n }))} />
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

export async function LeadershipView({ ctx }: { ctx: Ctx }) {
  const d = await leadershipHome(ctx);
  const leader = ctx.role === "owner" || ctx.role === "principal";
  return (
    <>
      <Section title="Today">
        <TileGrid>
          <LinkTile href="/app/attendance/reports" label="Attendance submitted" value={`${d.submitted} of ${d.sectionTotal}`} unit="sections" module="attendance" />
          <LinkTile href="/app/attendance/reports" label="Students present" value={d.presentPercent ?? "-"} unit={d.presentPercent === null ? undefined : "%"} module="attendance" />
          <LinkTile href="/app/attendance/staff" label="Staff absent" value={d.absentStaff.length} module="attendance" />
          <LinkTile href="/app/timetable/substitutions" label="Substitutions" value={d.subs} module="timetable" />
        </TileGrid>
      </Section>
      <div className="mb-12 grid gap-6 lg:grid-cols-3">
        <Panel title="Pending approvals">
          <div className="flex flex-col">
            <ListRow title="Staff leave" trailing={d.staffLeave} href="/app/leave" chevron />
            <ListRow title="Student leave" trailing={d.studentLeave} href="/app/leave/students" chevron />
            {leader && <ListRow title="Refunds" trailing={d.refunds} href="/app/fees/refunds" chevron />}
            <ListRow title="Exam subjects to lock" trailing={d.toLock} href="/app/exams" chevron />
          </div>
        </Panel>
        <Panel title="Recent incidents" linkLabel="Front office" href="/app/front-office">
          <p className="body3 -mt-3 text-ink-3">Last 7 days</p>
          <div className="flex flex-col">
            <ListRow title="Infirmary visits" trailing={d.infirmary} href="/app/front-office" chevron />
            <ListRow title="Gate passes" trailing={d.gate} href="/app/front-office" chevron />
            <ListRow title="Emergency notices" trailing={d.emergency} href="/app/notices" chevron />
          </div>
        </Panel>
        <Panel title="Absent staff" href="/app/attendance/staff">
          {d.absentStaff.length === 0 ? (
            <p className="body2 text-ink-2">Everyone is in today.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.absentStaff.map((s) => (
                <li key={s.id}>
                  <Link href={`/app/staff/${s.id}`} className="body2 hover:underline">{s.name}</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

export async function AccountantView({ ctx }: { ctx: Ctx }) {
  const d = await accountantHome(ctx);
  return (
    <>
      <TileGrid>
        <LinkTile href="/app/fees/reports?r=daybook" label="Collected today" value={formatPaisa(d.todayTotal)} module="fees" />
        <LinkTile href="/app/fees/invoices" label="Billed this month" value={formatPaisa(d.billed)} module="fees" />
        <LinkTile href="/app/fees/reports?r=daybook" label="Collected this month" value={formatPaisa(d.collected)} module="fees" />
        <LinkTile href="/app/fees/dues" label="Still to collect" value={formatPaisa(Math.max(0, d.billed - d.collected))} module="fees" />
      </TileGrid>
      <div className="mb-12">
        <Panel title="Top dues" href="/app/fees/dues" linkLabel="All dues">
          {d.topDues.length === 0 ? (
            <p className="body2 text-ink-2">No outstanding dues.</p>
          ) : (
            <div className="flex flex-col">
              {d.topDues.map((r) => (
                <ListRow key={r.studentId} title={r.student} subtitle={r.section ?? undefined} trailing={formatPaisa(r.outstanding)} href={`/app/students/${r.studentId}`} chevron />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

export async function TeacherView({ ctx }: { ctx: Ctx }) {
  const d = await teacherHome(ctx);
  return (
    <>
      <TileGrid>
        <LinkTile href="/app/homework" label="Homework due this week" value={d.homeworkDue} module="homework" />
        <LinkTile href="/app/messages" label="Unread parent messages" value={d.unread} module="messages" />
        <LinkTile href="/app/exams" label="Marks sheets open" value={d.sheets.length} module="exams" />
      </TileGrid>
      <div className="mb-12 grid gap-6 lg:grid-cols-2">
        <Panel title="My sections today" href="/app/attendance" linkLabel="Attendance">
          {d.sections.length === 0 ? (
            <p className="body2 text-ink-2">No sections are assigned to you yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {d.sections.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-4">
                  <span className="label1">{s.label}</span>
                  {s.taken ? (
                    <StatusPill status="submitted">Taken</StatusPill>
                  ) : (
                    <Link href={`/app/attendance?section=${s.id}`} className="cp-btn cp-btn--secondary cp-btn--sm">Take attendance</Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Marks sheets to fill" href="/app/exams" linkLabel="Exams">
          {d.sheets.length === 0 ? (
            <p className="body2 text-ink-2">No marks sheets are open for your subjects.</p>
          ) : (
            <div className="flex flex-col">
              {d.sheets.map((s) => (
                <ListRow key={`${s.id}${s.sectionId}`} title={`${s.subject}, ${s.section}`} subtitle={s.exam} href={`/app/exams/${s.examId}/marks/${s.id}?section=${s.sectionId}`} chevron />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

export async function OfficeView({ ctx }: { ctx: Ctx }) {
  const d = await officeHome(ctx);
  return (
    <TileGrid>
      <LinkTile href="/app/front-office" label="Visitors today" value={d.visitors} module="notices" />
      <LinkTile href="/app/front-office" label="Gate passes today" value={d.gatePasses} module="attendance" />
      <LinkTile href="/app/admissions" label="Open applications" value={d.openApplications} module="academics" />
    </TileGrid>
  );
}

export async function TransportView({ ctx }: { ctx: Ctx }) {
  const d = await transportHome(ctx);
  return (
    <TileGrid>
      <LinkTile href="/app/transport" label="Active trips" value={d.active} module="transport" />
      <LinkTile href="/app/transport" label="Late trips today" value={d.late} module="transport" />
    </TileGrid>
  );
}
