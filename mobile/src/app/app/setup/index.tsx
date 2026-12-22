import { go } from "~/lib/navigation";
import { Group, Page, Row, Section } from "~/ui";

const LINKS = [
  ["/app/setup/profile", "School profile", "Name, contact, logo and signature", "building"],
  ["/app/setup/years", "Years and terms", "The academic year in use and its terms", "timetable"],
  ["/app/setup/calendar", "Calendar", "Holidays, events and exam days", "calendar"],
  ["/app/setup/structure", "Grades and sections", "Levels, grades, sections and +2 streams", "layers"],
  ["/app/setup/subjects", "Subjects", "Full marks and which grades take what", "book"],
  ["/app/setup/schedule", "Bell schedule", "Periods and breaks in a school day", "clock"],
  ["/app/setup/more", "Rooms, houses and rules", "Rooms, houses, leave types and grading", "settings"],
] as const;

export default function Setup() {
  return (
    <Page title="School setup">
      <Section description="The foundations every other part of Campus reads from.">
        <Group>
        {LINKS.map(([href, title, body, icon], i) => <Row key={href} title={title} subtitle={body} icon={icon} onPress={() => go(href)} last={i === LINKS.length - 1} />)}
        </Group>
      </Section>
    </Page>
  );
}
