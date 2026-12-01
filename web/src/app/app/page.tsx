import type { Metadata } from "next";
import Link from "next/link";
import { Banner, Icon } from "@/campus";
import { AccountantView, LeadershipView, OfficeView, OwnerView, TeacherView, TransportView } from "@/components/dashboard/views";
import { PageBody } from "@/components/kit/page";
import { formatBs, todayIso } from "@campus/core/bs";
import { LEADERS } from "@campus/core/roles";
import { requireSchool, type Ctx } from "@/server/context";
import { greeting, setupSteps } from "@/server/dashboard";

export const metadata: Metadata = { title: "Home" };

function RoleHome({ ctx }: { ctx: Ctx }) {
  if (!ctx.year) {
    return (
      <Banner tone="warning" title="No current academic year" action={<Link href="/app/setup/years" className="cp-btn cp-btn--secondary cp-btn--sm">Set up years</Link>}>
        Dashboards need a current year. Add one to see today's numbers.
      </Banner>
    );
  }
  switch (ctx.role) {
    case "owner":
      return (
        <>
          <OwnerView ctx={ctx} />
          <LeadershipView ctx={ctx} />
        </>
      );
    case "principal":
    case "coordinator":
      return <LeadershipView ctx={ctx} />;
    case "accountant":
      return <AccountantView ctx={ctx} />;
    case "teacher":
      return <TeacherView ctx={ctx} />;
    case "office":
      return <OfficeView ctx={ctx} />;
    case "transport":
      return <TransportView ctx={ctx} />;
    case "driver":
      return (
        <Banner tone="info" title="Your trips live in the Campus app" action={<Link href="/app/driver" className="cp-btn cp-btn--secondary cp-btn--sm">Open trips</Link>}>
          Start trips, mark boarding and share the bus location from your phone.
        </Banner>
      );
    case "student":
      return (
        <Banner tone="info" title="Use the Campus app on your phone" action={<Link href="/app/classroom" className="cp-btn cp-btn--secondary cp-btn--sm">Open classroom</Link>}>
          Your classroom works here too. Timetable, results, fees and bus are in the Campus app. Sign in there with this email.
        </Banner>
      );
  }
}

export default async function Home({ searchParams }: PageProps<"/app">) {
  const ctx = await requireSchool();
  const { welcome } = await searchParams;
  const steps = await setupSteps(ctx);
  const remaining = steps.filter((s) => !s.done).length;
  const firstName = ctx.user.name.split(" ")[0] || "there";

  return (
    <PageBody>
      <header className="mb-12">
        <p className="body2 text-ink-3">{formatBs(todayIso())} · {ctx.school.name}</p>
        <h1 className="moment1 mt-3">{greeting()}, {firstName}</h1>
        {welcome === "1" && <p className="body1 mt-4 max-w-xl text-ink-2">Your school is ready. Grades from Nursery to Grade 12, NEB grading and a bell schedule are already set up.</p>}
      </header>

      <RoleHome ctx={ctx} />

      {remaining > 0 && LEADERS.includes(ctx.role) && (
        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <h2 className="title1">Get your school live</h2>
              <p className="body2 mt-1.5 text-ink-2">{remaining} of {steps.length} steps left</p>
            </div>
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-bg-secondary" role="progressbar" aria-label="Setup progress" aria-valuenow={steps.length - remaining} aria-valuemax={steps.length}>
              <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${((steps.length - remaining) / steps.length) * 100}%` }} />
            </div>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="rise" style={{ "--i": i } as React.CSSProperties}>
                <Link href={step.href} className={`cp-card press hoverable flex h-full items-start gap-4 ${step.done ? "opacity-60" : ""}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${step.done ? "bg-success-tint text-success-text" : "border border-line-2 text-ink-3"}`}>
                    {step.done ? <Icon name="check" size={16} /> : <span className="label2 cp-num">{i + 1}</span>}
                  </span>
                  <span className="min-w-0 pt-1">
                    <span className={`label1 block ${step.done ? "line-through" : ""}`}>{step.title}</span>
                    <span className="body3 mt-1.5 block text-ink-2">{step.body}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </PageBody>
  );
}
