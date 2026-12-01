import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon, ModuleIcon, type ModuleName } from "@/campus";
import { getSession } from "@/server/context";
import { LogoMark } from "@/components/logo";

const MODULES: { name: ModuleName; title: string; body: string }[] = [
  { name: "attendance", title: "Attendance in seconds", body: "Everyone starts present. Teachers tap the exceptions and guardians hear about an absence right away." },
  { name: "fees", title: "Fees that reconcile themselves", body: "Invoices by BS month, concessions, sibling discounts and receipts numbered the way your auditor expects." },
  { name: "exams", title: "Report cards worth framing", body: "NEB letter grades and GPA, theory and practical, locked marks and results published on the hour you choose." },
  { name: "timetable", title: "A timetable without clashes", body: "Elective blocks for +2, teacher and room clash checks, and substitutions when someone is away." },
  { name: "transport", title: "Every bus, every stop", body: "Routes, stops and pickup and drop assignments, with the transport fee billed alongside tuition." },
  { name: "notices", title: "Notices people actually read", body: "Send to a section, a route or the whole school, and see who never opened it." },
];

const NEPAL = [
  { icon: "calendar", title: "Bikram Sambat everywhere", body: "Every date picker, fee month and academic year is BS first, with AD a hover away." },
  { icon: "cap", title: "NEB grading as data", body: "Grade bands live in the database, so a rule change is an edit, not a release." },
  { icon: "wallet", title: "Rupees, lakhs and crores", body: "Money is stored in paisa and shown the way your accountant writes it: ₹1,25,000." },
  { icon: "upload", title: "Live in under two weeks", body: "Bring your Excel sheets. Every row is checked before anything is saved." },
];

export default async function Landing() {
  if (await getSession()) redirect("/app");

  return (
    <div className="min-h-dvh bg-canvas">
      <nav className="sticky top-0 z-30 border-b border-line bg-[var(--blur-bg)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-5">
          <LogoMark />
          <span className="title2">Campus</span>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="cp-btn cp-btn--ghost cp-btn--sm">Sign in</Link>
            <Link href="/login?new=1" className="cp-btn cp-btn--primary cp-btn--sm">Start your school</Link>
          </div>
        </div>
      </nav>

      <header className="relative overflow-hidden">
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-5 pt-24 pb-24 text-center sm:pt-32 sm:pb-28">
          <h1 className="rise display1 text-[clamp(2.5rem,7vw,4.75rem)]" style={{ "--i": 1 } as React.CSSProperties}>
            Run your whole school
            <span className="block">
              <span className="whitespace-nowrap">from <em className="accent-italic">one</em> place.</span>
            </span>
          </h1>

          <p className="rise body1 mt-8 max-w-[34rem] text-[1.0625rem] text-ink-2 sm:text-lg" style={{ "--i": 2 } as React.CSSProperties}>
            Admissions, attendance, timetables, exams, fees, transport and every message home. One calm system your office, teachers and parents will actually use.
          </p>

          <div className="rise mt-11 flex w-full flex-col justify-center gap-3 min-[420px]:w-auto min-[420px]:flex-row" style={{ "--i": 3 } as React.CSSProperties}>
            <Link href="/login?new=1" className="cp-btn cp-btn--primary cp-btn--lg px-7">
              Start your school <Icon name="arrow-right" size={18} />
            </Link>
            <Link href="/login" className="cp-btn cp-btn--secondary cp-btn--lg px-7">Sign in</Link>
          </div>
          <p className="rise body3 mt-5 text-ink-3" style={{ "--i": 3 } as React.CSSProperties}>Set up in an afternoon. Bring your Excel sheets.</p>

          <dl className="rise mt-20 grid w-full max-w-2xl grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-bg shadow-[var(--shadow-card)]" style={{ "--i": 4 } as React.CSSProperties}>
            {[["10s", "to take a roll of 40"], ["2 min", "absence alert to home"], ["0", "bank statements to match"]].map(([value, label]) => (
              <div key={label} className="flex flex-col items-center px-3 py-6 sm:px-6 sm:py-7">
                <dt className="moment2 cp-num">{value}</dt>
                <dd className="body3 mt-2 text-ink-2">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <section className="border-t border-line bg-bg py-24 sm:py-28">
        <div className="mx-auto max-w-6xl px-5">
          <p className="label2 tracking-[0.06em] text-ink-3 uppercase">Every module</p>
          <h2 className="display3 mt-4 max-w-2xl">The work your school does every day, finally in one place.</h2>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m, i) => (
              <article key={m.name} className="rise cp-card p-7" style={{ "--i": i } as React.CSSProperties}>
                <ModuleIcon name={m.name} size={56} />
                <h3 className="title2 mt-6">{m.title}</h3>
                <p className="body2 mt-2.5 text-ink-2">{m.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-24 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="label2 tracking-[0.06em] text-ink-3 uppercase">Made in Nepal</p>
            <h2 className="moment2 mt-4 max-w-sm">A Nepali product, not a translated one.</h2>
            <p className="body1 mt-5 max-w-sm text-ink-2">The calendar, the grading, the money and the way schools switch systems in Baisakh are built in from day one.</p>
          </div>
          <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {NEPAL.map((n) => (
              <div key={n.title}>
                <span className="cp-well cp-well--brand size-11">
                  <Icon name={n.icon} size={22} />
                </span>
                <h3 className="title3 mt-5">{n.title}</h3>
                <p className="body2 mt-2 text-ink-2">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-24">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-[var(--radius-xl)] bg-[#18181b] px-8 py-14 text-white sm:flex-row sm:items-center sm:px-14">
          <div className="flex-1">
            <h2 className="moment2">Set up your school this afternoon.</h2>
            <p className="body1 mt-3 text-white/70">Create your school, invite your office team and import your students from Excel.</p>
          </div>
          <Link href="/login?new=1" className="cp-btn cp-btn--lg bg-highlight text-[#18181b] hover:bg-[#fffa8a]">
            Start your school <Icon name="arrow-right" size={20} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-bg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-4 px-5 py-10 text-ink-3">
          <LogoMark size={24} />
          <span className="body3">Campus · School operating system for Nepal</span>
          <span className="body3 ml-auto">Schools pay. Parents never do.</span>
        </div>
      </footer>
    </div>
  );
}
