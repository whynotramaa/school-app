import { ClassView } from "~/features/classroom/class-view";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Empty, Group, HueBar, hueOf, Page, Pill, Row } from "~/ui";

type Class = NonNullable<ReturnType<typeof useLoad<"classroom.list">>["data"]>["classes"][number];

export default function Classroom() {
  const q = useLoad("classroom.list");
  if (q.data?.student) {
    return q.data.sectionId ? <ClassView id={q.data.sectionId} /> : (
      <Page title="Class">
        <Empty card module="academics" title="You're not in a class yet" body="Once the school places you in a section, your classroom shows up here." />
      </Page>
    );
  }
  return (
    <Page q={q} title="Classes">
      {(d) =>
        d.classes.length ? (
          <Group>
            {d.classes.map((c, i) => <ClassRow key={c.id} c={c} last={i === d.classes.length - 1} />)}
          </Group>
        ) : (
          <Empty card module="academics" title="No classes yet" body="Classes appear once the principal assigns you subjects in a section." />
        )
      }
    </Page>
  );
}

function ClassRow({ c, last }: { c: Class; last: boolean }) {
  const taught = c.subjects.length && c.subjects.length <= 3 ? c.subjects.join(", ") : null;
  return (
    <Row
      leading={<HueBar hue={hueOf(c.label)} height={36} />}
      title={c.label}
      subtitle={[c.classTeacher ? "Class teacher" : null, taught, `${c.students} students`].filter(Boolean).join(" · ")}
      meta={c.last ? `${c.last.authorName}: ${c.last.body}` : null}
      trailing={c.due > 0 ? <Pill tone="warning" label={`${c.due} due`} /> : undefined}
      onPress={() => go(`/app/classroom/${c.id}`)}
      accessibilityLabel={`${c.label}, ${c.students} students, ${c.due} homework due`}
      last={last}
    />
  );
}
