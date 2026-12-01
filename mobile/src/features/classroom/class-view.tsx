import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Art, Avatar, Button, Card, DateStamp, Empty, Enter, FactRow, FileLinks, Group, Halftone, Page, Pill, Press, Row, Section, Segmented, subjectArt, surface, Text, themed, useColors, useSheet, useWiggle } from "~/ui";
import { serif } from "~/ui/theme";
import { Composer } from "./composer";
import { PostCard } from "./post";

type Tab = "stream" | "work" | "subjects";

function SubjectTile({ name, teacher, onPress }: { name: string; teacher: string | null; onPress: () => void }) {
  const s = useStyles();
  const w = useWiggle();
  const { width } = useWindowDimensions();
  return (
    <Press onPress={onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} accessibilityLabel={`${name}, ${teacher ?? "No teacher assigned"}. Open channel`} style={[s.subject, { width: (width - 40 - 12) / 2 }]}>
      <Art name={subjectArt(name)} size={48} wiggle={w.value} />
      <View style={{ gap: 8 }}>
        <Text v="label1" numberOfLines={1}>{name}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {teacher ? <Avatar name={teacher} size={20} /> : null}
          <Text v="body3" color="textTertiary" numberOfLines={1} style={{ flex: 1 }}>{teacher ?? "No teacher yet"}</Text>
        </View>
      </View>
    </Press>
  );
}

export function ClassView({ id }: { id: string }) {
  const q = useLoad("classroom.detail", { id }, { refetchInterval: 30_000 });
  const [tab, setTab] = useState<Tab>("stream");
  const compose = useSheet();
  const s = useStyles();
  const c = useColors();
  const today = todayIso();
  return (
    <>
      <Page q={q} title={q.data?.label ?? "Class"}>
        {(d) => (
          <>
            <Enter i={0}>
              <Card style={{ overflow: "hidden", gap: 24 }}>
                <Halftone color={c.brand} width={200} height={150} opacity={0.32} />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                  <Art name="cap" size={64} pop />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text v="label2" color="textSecondary">{d.staff ? "Your class" : "My class"}</Text>
                    <Text v="headline3" style={serif}>{d.label}</Text>
                  </View>
                </View>
                <FactRow
                  items={[
                    { art: "users", label: "Students", value: d.students },
                    { art: "book", label: "Subjects", value: d.subjects.length, onPress: () => setTab("subjects") },
                    { art: "clipboard", label: "Due", value: d.pending.length, onPress: () => setTab("work") },
                  ]}
                />
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <Button label="Chats" icon="message" variant="secondary" grow onPress={() => go(`/app/classroom/${id}/channels`)} />
                  {d.staff && <Button label="Post" icon="plus" grow onPress={() => compose.show()} />}
                </View>
              </Card>
            </Enter>
            <Segmented value={tab} onChange={setTab} label="Classroom view" options={[{ value: "stream", label: "Stream" }, { value: "work", label: `Work${d.pending.length ? ` · ${d.pending.length}` : ""}` }, { value: "subjects", label: "Subjects" }]} />
            {tab === "stream" &&
              (d.posts.length ? (
                <View style={{ gap: 12 }}>
                  {d.posts.map((p, i) => (
                    <Enter key={p.id} i={i}>
                      <PostCard post={p} />
                    </Enter>
                  ))}
                </View>
              ) : (
                <Empty card module="homework" title="Nothing posted yet" body={d.staff ? "Share an update, study material, questions to prepare or a quick poll." : "Updates, materials and polls from your teachers show up here."} />
              ))}
            {tab === "work" && (
              <>
                {d.pending.length ? (
                  <View style={{ gap: 12 }}>
                    {d.pending.map((w, i) => (
                      <Enter key={w.id} i={i}>
                        <Card style={{ overflow: "hidden" }}>
                          {w.dueOn === today ? <Halftone color={c.warning} width={140} height={100} opacity={0.3} /> : null}
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                            <DateStamp iso={w.dueOn} tone={w.dueOn === today ? "error" : "brand"} />
                            <View style={{ flex: 1, gap: 4 }}>
                              <Text v="label3" color="textTertiary" numberOfLines={1}>{w.subject}{w.teacher ? ` · ${w.teacher}` : ""}</Text>
                              <Text v="title3">{w.title}</Text>
                            </View>
                            <Art name={subjectArt(w.subject)} size={40} />
                          </View>
                          {w.dueOn === today ? <Pill tone="warning" label="Due today" style={{ alignSelf: "flex-start" }} /> : null}
                          {w.body ? <Text v="body2" selectable>{w.body}</Text> : null}
                          <FileLinks files={w.attachments} />
                        </Card>
                      </Enter>
                    ))}
                  </View>
                ) : (
                  <Empty card icon="check-circle" title="All caught up" body="No homework is due for this class." />
                )}
                {d.staff && <Button label="Assign homework" icon="plus" variant="secondary" onPress={() => go("/app/homework")} />}
                {d.past.length > 0 && (
                  <Section title="Recently due">
                    <Group>
                      {d.past.map((w, i) => <Row key={w.id} leading={<Art name={subjectArt(w.subject)} size={32} />} title={w.title} subtitle={`${w.subject} · ${formatBs(w.dueOn, "short")}`} last={i === d.past.length - 1} />)}
                    </Group>
                  </Section>
                )}
              </>
            )}
            {tab === "subjects" &&
              (d.subjects.length ? (
                <View style={s.grid}>
                  {d.subjects.map((x) => <SubjectTile key={x.id} name={x.name} teacher={x.teacher} onPress={() => go(`/app/classroom/${id}/chat?channel=${x.id}`)} />)}
                </View>
              ) : (
                <Empty card module="academics" title="No subjects yet" body="Subjects appear once the school sets them for this grade." />
              ))}
          </>
        )}
      </Page>
      {compose.open && q.data && <Composer sectionId={id} label={q.data.label} subjects={q.data.postSubjects} onClose={compose.close} />}
    </>
  );
}

const useStyles = themed((c) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  subject: { ...surface(c, 20), minHeight: 132, padding: 16, justifyContent: "space-between", gap: 16 },
}));
