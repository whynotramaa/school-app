import { useLocalSearchParams } from "expo-router";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Banner, Empty, Group, Page, Pill, Row, Section } from "~/ui";

export default function MarksIndex() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("exams.marks", { id });
  return (
    <Page q={q} title="Marks entry">
      {(d) =>
        !d.groups.length ? (
          <Empty module="exams" title="No subjects for you in this exam" body={d.academic ? "Add grades to the exam in setup first." : "Marks entry shows the sections and subjects you teach. Ask the coordinator to assign them."} />
        ) : (
          <>
            {d.status === "draft" && <Banner tone="info" title="Marks entry has not opened">You can look at the sheets, but marks can't be saved until the coordinator opens marks entry.</Banner>}
            {(d.status === "locked" || d.status === "published") && <Banner tone="info" title="Marks are locked">Sheets are read-only.</Banner>}
            {d.groups.map(({ section, sheets }) => (
              <Section key={section.id} title={section.label}>
                <Group>
                  {sheets.map((sh, i) => (
                    <Row
                      key={sh.id}
                      title={sh.name}
                      subtitle={`Theory ${sh.theoryFull}${sh.practicalFull > 0 ? ` · Practical ${sh.practicalFull}` : ""}${sh.locked ? " · Locked" : ""}`}
                      trailing={<Pill status={sh.total > 0 && sh.entered >= sh.total ? "approved" : sh.entered > 0 ? "pending" : "not-started"} label={`${sh.entered} of ${sh.total}`} />}
                      onPress={() => go(`/app/exams/${id}/marks/${sh.id}?section=${section.id}`)}
                      last={i === sheets.length - 1}
                    />
                  ))}
                </Group>
              </Section>
            ))}
          </>
        )
      }
    </Page>
  );
}
