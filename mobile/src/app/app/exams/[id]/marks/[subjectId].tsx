import { useLocalSearchParams } from "expo-router";
import { MarksSheet } from "~/features/exams/marks-sheet";
import { useLoad } from "~/lib/query";
import { Banner, Empty, Page, Text } from "~/ui";

export default function MarksSheetScreen() {
  const { id, subjectId, section } = useLocalSearchParams<{ id: string; subjectId: string; section: string }>();
  const q = useLoad("exams.sheet", { id, subjectId, section });
  return (
    <Page q={q} title="Marks">
      {(d) => (
        <>
          <Text v="title2" accessibilityRole="header">{d.title}</Text>
          {d.readOnly && (
            <Banner tone="info" title={d.locked || d.status !== "marks_open" ? "This sheet is locked" : "Marks entry is closed"}>
              {d.status === "draft" ? "The coordinator hasn't opened marks entry yet." : "Ask the coordinator to unlock it if something needs fixing."}
            </Banner>
          )}
          {d.rows.length === 0 ? <Empty module="exams" title="No students in this section" body="Students appear once they're enrolled in the section for this year." /> : <MarksSheet key={d.examSubjectId} {...d} />}
        </>
      )}
    </Page>
  );
}
