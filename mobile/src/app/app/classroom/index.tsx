import { View } from "react-native";
import { ClassView } from "~/features/classroom/class-view";
import { when } from "~/features/classroom/when";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Empty, Page, Press, Text, themed, usePastel } from "~/ui";
import { serif } from "~/ui/theme";

export default function Classroom() {
  const q = useLoad("classroom.list");
  if (q.data?.student) {
    return q.data.sectionId ? <ClassView id={q.data.sectionId} /> : (
      <Page title="Class">
        <Empty card module="academics" title="You're not in a class yet" body="Once the school places you in a section, your classroom shows up here." />
      </Page>
    );
  }
  return <Teacher q={q} />;
}

function Teacher({ q }: { q: ReturnType<typeof useLoad<"classroom.list">> }) {
  const s = useStyles();
  const pastel = usePastel();
  return (
    <Page q={q} title="Classes">
      {(d) =>
        d.classes.length ? (
          <View style={{ gap: 12 }}>
            {d.classes.map((c, i) => (
              <Press key={c.id} onPress={() => go(`/app/classroom/${c.id}`)} scaleTo={0.98} accessibilityLabel={`${c.label}, ${c.students} students, ${c.due} due`} style={[s.card, { backgroundColor: pastel(i) }]}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text v="headline3" style={serif}>{c.label}</Text>
                    <Text v="body3" color="textSecondary" numberOfLines={1}>{c.classTeacher ? "Class teacher · " : ""}{c.subjects.join(", ") || "All subjects"}</Text>
                  </View>
                  {c.due > 0 && <View style={s.badge}><Text v="label3" num>{c.due} due</Text></View>}
                </View>
                <View style={s.meta}>
                  <Text v="label2" color="textSecondary" num>{c.students} students</Text>
                  <Text v="label3" color="textTertiary" numberOfLines={1} style={{ flex: 1, textAlign: "right" }}>{c.last ? `${c.last.authorName}: ${c.last.body}` : "No messages yet"}</Text>
                </View>
                {c.last ? <Text v="label3" color="textTertiary">{when(c.last.at)}</Text> : null}
              </Press>
            ))}
          </View>
        ) : (
          <Empty card module="academics" title="No classes yet" body="Classes appear once the principal assigns you subjects in a section." />
        )
      }
    </Page>
  );
}

const useStyles = themed((c) => ({
  card: { borderRadius: 24, padding: 20, gap: 16 },
  badge: { paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: "center", backgroundColor: c.bg },
  meta: { flexDirection: "row", alignItems: "center", gap: 12 },
}));
