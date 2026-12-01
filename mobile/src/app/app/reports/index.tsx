import { reportsFor } from "@campus/core/reports";
import { useSchool } from "~/lib/account";
import { go } from "~/lib/navigation";
import { Group, Page, Row, Section, Text } from "~/ui";

export default function Reports() {
  const { role } = useSchool();
  return (
    <Page title="Reports">
      <Text v="body2" color="textSecondary">Every report respects your role. Each one exports to Excel.</Text>
      {reportsFor(role).map((area) => (
        <Section key={area.title} title={area.title}>
          <Group>
            {area.items.map((r, i) => <Row key={r.href} title={r.title} subtitle={r.body} onPress={() => go(r.href)} last={i === area.items.length - 1} />)}
          </Group>
        </Section>
      ))}
    </Page>
  );
}
