import Link from "next/link";
import { StatTile } from "@/campus";
import { formatBs } from "@campus/core/bs";
import { TEACHING } from "@campus/core/roles";
import type { Ctx } from "@/server/context";
import { studentAttendance } from "@/server/student-records";

export async function AttendancePanel({ studentId, ctx }: { studentId: string; ctx: Ctx }) {
  const data = await studentAttendance(ctx, studentId);
  if (!data) return null;
  const { report, absences } = data;
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="title2">Attendance this month</h2>
        {TEACHING.includes(ctx.role) && data.sectionId && <Link href={`/app/attendance/reports?view=student&section=${data.sectionId}&student=${studentId}&month=${data.month}`} className="label2 text-brand-text">Reports</Link>}
      </div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <StatTile label="Attendance" value={report.pct === null ? "No data" : `${report.pct}%`} module="attendance" />
        <StatTile label="Present" value={report.present} />
        <StatTile label="Late" value={report.late} />
        <StatTile label="Absent" value={report.absent} />
      </div>
      <h3 className="label1 mt-8 mb-3">Recent absences</h3>
      {absences.length === 0 ? (
        <p className="body2 text-ink-2">No absences this month.</p>
      ) : (
        <ul className="cp-card flex flex-col p-0">
          {absences.map((a, i) => (
            <li key={a.id} className={`body2 flex items-center justify-between gap-4 px-5 py-3 sm:px-6 ${i ? "border-t border-line" : ""}`}>
              <span>{formatBs(a.on)}</span>
              <span className="text-ink-3">{a.period ? `${a.period}${a.subject ? ` · ${a.subject}` : ""}` : "Whole day"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
