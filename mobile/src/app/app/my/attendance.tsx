import { MonthReport } from "~/features/attendance/marks";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Page, Select } from "~/ui";

export default function MyAttendance() {
  const [p, set] = useParams("month");
  const q = useLoad("my.attendance", p);
  return (
    <Page q={q} title="Attendance">
      {(d) => (
        <>
          <Select label="Month" value={d.month} options={d.months} onChange={(v) => set({ month: v })} />
          <MonthReport report={d.report} />
        </>
      )}
    </Page>
  );
}
