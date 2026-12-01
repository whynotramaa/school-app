import { View } from "react-native";
import { ClassView } from "~/features/classroom/class-view";
import { when } from "~/features/classroom/when";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Art, Avatar, Card, Empty, Enter, Halftone, Page, Pill, Press, subjectArt, Text, themed, useColors, useWiggle } from "~/ui";
import { serif } from "~/ui/theme";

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
          <View style={{ gap: 16 }}>
            {d.classes.map((c, i) => (
              <Enter key={c.id} i={i}>
                <ClassCard c={c} />
              </Enter>
            ))}
          </View>
        ) : (
          <Empty card module="academics" title="No classes yet" body="Classes appear once the principal assigns you subjects in a section." />
        )
      }
    </Page>
  );
}

function ClassCard({ c }: { c: Class }) {
  const s = useStyles();
  const colors = useColors();
  const w = useWiggle();
  const shown = c.subjects.slice(0, 5);
  return (
    <Press onPress={() => go(`/app/classroom/${c.id}`)} onPressIn={w.onPressIn} onPressOut={w.onPressOut} scaleTo={0.98} accessibilityLabel={`${c.label}, ${c.students} students, ${c.due} due`}>
      <Card style={{ overflow: "hidden", gap: 20 }}>
        <Halftone color={colors.brand} width={170} height={120} opacity={0.3} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Art name="cap" size={56} wiggle={w.value} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text v="headline3" style={serif}>{c.label}</Text>
            <Text v="body3" color="textSecondary" numberOfLines={1}>{c.classTeacher ? "Class teacher" : "Subject teacher"} · {c.students} students</Text>
          </View>
          {c.due > 0 ? <Pill tone="warning" label={`${c.due} due`} /> : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {shown.length ? shown.map((name) => <Art key={name} name={subjectArt(name)} size={32} />) : <Art name="book" size={32} />}
          <Text v="label2" color="textSecondary" numberOfLines={1} style={{ flex: 1, marginLeft: 4 }}>{c.subjects.join(", ") || "All subjects"}</Text>
        </View>
        <View style={s.last}>
          {c.last ? <Avatar name={c.last.authorName} size={28} /> : <Art name="message" size={28} />}
          <Text v="body3" color="textSecondary" numberOfLines={1} style={{ flex: 1 }}>{c.last ? `${c.last.authorName}: ${c.last.body}` : "No messages yet"}</Text>
          {c.last ? <Text v="label3" color="textTertiary">{when(c.last.at)}</Text> : null}
        </View>
      </Card>
    </Press>
  );
}

const useStyles = themed((c) => ({
  last: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.bgSecondary },
}));
