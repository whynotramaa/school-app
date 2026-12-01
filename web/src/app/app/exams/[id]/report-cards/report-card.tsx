import { formatBs } from "@campus/core/bs";
import { formatMark, type SubjectResult } from "@campus/core/grading";
import { CAS_RATINGS as RATINGS, REPORT_TITLES as TITLES } from "@campus/core/exams";

export type CardData = {
  school: { name: string; address: string | null; phone: string | null; email: string | null; logoUrl: string | null; signatureUrl: string | null };
  examName: string;
  termName: string | null;
  yearBs: number;
  kind: "pre_primary" | "basic" | "secondary" | "plus_two";
  sectionLabel: string;
  student: { id: string; name: string; admissionNo: string; rollNo: number | null; dob: string | null };
  subjects: { id: string; name: string; code: string | null; creditHours: number | null; result: SubjectResult }[];
  overall: { gpa: number | null; letter: string; remark: string; ng: boolean; complete: boolean; total: number; full: number; percent: number };
  rank: number | null;
  attendance: { present: number; total: number } | null;
  cas: { subject: string; indicator: string; rating: number }[];
};

const cell = "border border-neutral-400 px-2 py-1.5";
const head = `${cell} bg-neutral-100 text-left font-semibold`;

export function ReportCard({ data }: { data: CardData }) {
  const { school, student, subjects, overall, kind } = data;
  const plusTwo = kind === "plus_two";
  const secondary = kind === "secondary";
  const ngSubjects = subjects.filter((s) => s.result.ng).map((s) => s.name);
  return (
    <article className="rc-sheet mx-auto w-full max-w-[794px] bg-white p-10 text-sm leading-6 text-black shadow-[var(--shadow-card)]">
      <header className="flex items-center gap-5 border-b-2 border-black pb-4">
        {school.logoUrl && <img src={school.logoUrl} alt="" className="size-16 object-contain" />}
        <div className="flex-1 text-center">
          <h1 className="font-serif text-2xl font-semibold">{school.name}</h1>
          <p className="text-xs">{[school.address, school.phone, school.email].filter(Boolean).join(" · ")}</p>
        </div>
        {school.logoUrl && <div className="size-16" />}
      </header>

      <div className="mt-5 text-center">
        <h2 className="text-lg font-semibold uppercase tracking-wide">{TITLES[kind]}</h2>
        <p>{data.examName}{data.termName ? ` · ${data.termName}` : ""} · BS {data.yearBs}</p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-1">
        <div className="flex gap-2"><dt className="w-28 font-semibold">Name</dt><dd>{student.name}</dd></div>
        <div className="flex gap-2"><dt className="w-28 font-semibold">Class</dt><dd>{data.sectionLabel}</dd></div>
        <div className="flex gap-2"><dt className="w-28 font-semibold">{plusTwo ? "Symbol no." : "Admission no."}</dt><dd>{student.admissionNo}</dd></div>
        <div className="flex gap-2"><dt className="w-28 font-semibold">Roll no.</dt><dd>{student.rollNo ?? ""}</dd></div>
        {student.dob && <div className="flex gap-2"><dt className="w-28 font-semibold">Date of birth</dt><dd>{formatBs(student.dob)}</dd></div>}
      </dl>

      <table className="mt-5 w-full border-collapse">
        <thead>
          {plusTwo || secondary ? (
            <tr>
              {plusTwo && <th className={head}>Code</th>}
              <th className={head}>Subject</th>
              <th className={`${head} text-right`}>CH</th>
              <th className={`${head} text-right`}>Theory</th>
              <th className={`${head} text-right`}>{plusTwo ? "Internal" : "Practical"}</th>
              <th className={`${head} text-right`}>Total</th>
              <th className={`${head} text-center`}>Grade</th>
              <th className={`${head} text-right`}>GPA</th>
            </tr>
          ) : (
            <tr>
              <th className={head}>Subject</th>
              <th className={`${head} text-right`}>Full marks</th>
              <th className={`${head} text-right`}>Obtained</th>
              <th className={`${head} text-center`}>Grade</th>
              <th className={head}>Remark</th>
            </tr>
          )}
        </thead>
        <tbody>
          {subjects.map(({ id, name, code, creditHours, result: r }) => {
            const status = r.absent ? "ABS" : null;
            return plusTwo || secondary ? (
              <tr key={id}>
                {plusTwo && <td className={cell}>{code}</td>}
                <td className={cell}>{name}</td>
                <td className={`${cell} text-right`}>{creditHours ?? ""}</td>
                <td className={`${cell} text-right`}>{status ?? (r.theoryFull ? `${formatMark(r.theory)}/${r.theoryFull}` : "")}</td>
                <td className={`${cell} text-right`}>{status ?? (r.practicalFull ? `${formatMark(r.practical)}/${r.practicalFull}` : "")}</td>
                <td className={`${cell} text-right`}>{r.complete && !r.absent ? formatMark(r.total) : ""}</td>
                <td className={`${cell} text-center font-semibold`}>{r.letter}</td>
                <td className={`${cell} text-right`}>{r.gpa?.toFixed(2) ?? ""}</td>
              </tr>
            ) : (
              <tr key={id}>
                <td className={cell}>{name}</td>
                <td className={`${cell} text-right`}>{r.full}</td>
                <td className={`${cell} text-right`}>{status ?? (r.complete ? formatMark(r.total) : "")}</td>
                <td className={`${cell} text-center font-semibold`}>{r.letter}</td>
                <td className={cell}>{r.remark}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-4">
        <p><span className="font-semibold">GPA</span> {overall.gpa?.toFixed(2) ?? "Pending"}</p>
        <p><span className="font-semibold">Grade</span> {overall.letter || "Pending"}</p>
        <p><span className="font-semibold">Percent</span> {overall.complete ? `${overall.percent}%` : "Pending"}</p>
        <p><span className="font-semibold">Rank</span> {data.rank ?? "Not ranked"}</p>
      </div>
      {overall.ng && <p className="mt-2">Not graded in {ngSubjects.join(", ")}. Each theory and practical component needs at least 35 percent.</p>}
      {data.attendance && (
        <p className="mt-2"><span className="font-semibold">Attendance</span> {data.attendance.present} of {data.attendance.total} days</p>
      )}

      {data.cas.length > 0 && (
        <>
          <h3 className="mt-5 mb-2 font-semibold">Continuous assessment</h3>
          <table className="w-full border-collapse">
            <thead><tr><th className={head}>Subject</th><th className={head}>Indicator</th><th className={head}>Level</th></tr></thead>
            <tbody>
              {data.cas.map((c) => (
                <tr key={`${c.subject}${c.indicator}`}><td className={cell}>{c.subject}</td><td className={cell}>{c.indicator}</td><td className={cell}>{RATINGS[c.rating]}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div className="mt-5">
        <p className="font-semibold">Remarks</p>
        <p>{overall.remark}</p>
        <div className="mt-6 h-px bg-neutral-400" />
      </div>

      <footer className="mt-14 flex items-end justify-between gap-8">
        <div className="w-48 border-t border-black pt-1 text-center">Class teacher</div>
        <div className="w-48 text-center">
          {school.signatureUrl && <img src={school.signatureUrl} alt="Principal signature" className="mx-auto mb-1 h-12 object-contain" />}
          <div className="border-t border-black pt-1">Principal</div>
        </div>
      </footer>
    </article>
  );
}
