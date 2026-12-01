import { useLocalSearchParams } from "expo-router";
import { ReportCardView } from "~/features/exams/report-card";
import { printHtml, reportCardsHtml } from "~/features/print/documents";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Banner, Button, Empty, Group, Page, Row, Select } from "~/ui";

export default function ReportCards() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, set] = useParams("section", "student");
  const q = useLoad("exams.reportCards", { id, ...p });
  return (
    <Page q={q} title="Report cards">
      {(d) => (
        <>
          {d.sections.length === 0 ? (
            <Empty module="exams" title="No report cards to show" body="Add grades to this exam in setup. Class teachers see their own section." />
          ) : (
            <Select label="Section" placeholder="Choose a section" value={d.sectionId} options={d.sections} onChange={(v) => set({ section: v, student: undefined })} />
          )}
          {d.sectionId && !d.published && <Banner tone="warning" title="Results are not published">These cards are drafts until the exam is published.</Banner>}
          {d.sectionId && d.cards.length === 0 && <Empty module="exams" title="No students in this section" body="Students appear once they're enrolled for this year." />}
          {d.cards.length > 0 && <Button label={d.studentId ? "Print or save PDF" : `Print ${d.cards.length} report cards`} icon="printer" onPress={() => printHtml(reportCardsHtml(d.cards))} block />}
          {d.studentId ? (
            <>
              {d.cards.map((card) => <ReportCardView key={card.student.id} data={card} />)}
              <Button label="Whole section" variant="secondary" icon="users" onPress={() => set({ student: undefined })} block />
            </>
          ) : (
            d.cards.length > 0 && (
              <Group>
                {d.cards.map((card, i) => (
                  <Row key={card.student.id} title={card.student.name} subtitle={card.student.rollNo ? `Roll ${card.student.rollNo}` : card.student.admissionNo} value={card.overall.gpa?.toFixed(2) ?? "Pending"} meta={card.overall.ng ? "Not graded" : card.overall.letter || null} onPress={() => set({ student: card.student.id })} last={i === d.cards.length - 1} />
                ))}
              </Group>
            )
          )}
        </>
      )}
    </Page>
  );
}
