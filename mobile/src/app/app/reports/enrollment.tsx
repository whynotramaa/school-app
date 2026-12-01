import { ExportButton } from "~/lib/export";
import { useLoad } from "~/lib/query";
import { Empty, Group, Page, Row, Section } from "~/ui";

export default function Enrollment() {
  const q = useLoad("reports.enrollment");
  return (
    <Page q={q} title="Enrollment">
      {({ rows, months }) => (
        <>
          <Section title="By grade and section" description={`${rows.reduce((a, r) => a + r.total, 0).toLocaleString("en-IN")} active students.`} action={<ExportButton asLink action="reports.exportEnrollment" input={{ part: "sections" }} filename="enrollment" />}>
            {rows.length === 0 ? (
              <Empty card module="academics" title="No sections yet" body="Create sections in setup, then enroll students." />
            ) : (
              <Group>
                {rows.map((r, i) => <Row key={r.id} title={`${r.grade} ${r.section}`} subtitle={`${r.female} female · ${r.male} male${r.other ? ` · ${r.other} other or unknown` : ""}`} value={String(r.total)} last={i === rows.length - 1} />)}
              </Group>
            )}
          </Section>
          <Section title="Admissions and leavers" description="By Bikram Sambat month, from joining and leaving dates." action={<ExportButton asLink action="reports.exportEnrollment" input={{ part: "months" }} filename="admissions-and-leavers" />}>
            <Group>
              {months.map((m, i) => <Row key={m.month} title={m.month} subtitle={`${m.admitted} admitted · ${m.left} left`} last={i === months.length - 1} />)}
            </Group>
          </Section>
        </>
      )}
    </Page>
  );
}
