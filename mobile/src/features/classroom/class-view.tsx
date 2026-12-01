import { useState } from "react";
import { View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Button, Card, Empty, FileLinks, Group, Page, Pill, Row, Section, Segmented, Text, usePastel, useSheet } from "~/ui";
import { serif } from "~/ui/theme";
import { Composer } from "./composer";
import { PostCard } from "./post";

type Tab = "stream" | "work" | "subjects";

export function ClassView({ id }: { id: string }) {
  const q = useLoad("classroom.detail", { id }, { refetchInterval: 30_000 });
  const [tab, setTab] = useState<Tab>("stream");
  const compose = useSheet();
  const pastel = usePastel();
  const today = todayIso();
  return (
    <>
      <Page q={q} title={q.data?.label ?? "Class"}>
        {(d) => (
          <>
            <Card style={{ gap: 20, backgroundColor: pastel(3), borderColor: "transparent" }}>
              <View style={{ gap: 4 }}>
                <Text v="label2" color="textSecondary">{d.staff ? "Your class" : "My class"}</Text>
                <Text v="headline3" style={serif}>{d.label}</Text>
                <Text v="body3" color="textSecondary">{d.students} students · {d.subjects.length} subjects · {d.pending.length} due</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Button label="Chats" icon="message" variant="secondary" grow onPress={() => go(`/app/classroom/${id}/channels`)} />
                {d.staff && <Button label="Post" icon="plus" grow onPress={() => compose.show()} />}
              </View>
            </Card>
            <Segmented value={tab} onChange={setTab} label="Classroom view" options={[{ value: "stream", label: "Stream" }, { value: "work", label: `Work${d.pending.length ? ` · ${d.pending.length}` : ""}` }, { value: "subjects", label: "Subjects" }]} />
            {tab === "stream" &&
              (d.posts.length ? (
                <View style={{ gap: 12 }}>{d.posts.map((p) => <PostCard key={p.id} post={p} />)}</View>
              ) : (
                <Empty card module="homework" title="Nothing posted yet" body={d.staff ? "Share an update, study material, questions to prepare or a quick poll." : "Updates, materials and polls from your teachers show up here."} />
              ))}
            {tab === "work" && (
              <>
                {d.pending.length ? (
                  <View style={{ gap: 12 }}>
                    {d.pending.map((w) => (
                      <Card key={w.id} style={{ gap: 12 }}>
                        <View style={{ flexDirection: "row", gap: 12 }}>
                          <View style={{ flex: 1, gap: 4 }}>
                            <Text v="label3" color="textTertiary">{w.subject}{w.teacher ? ` · ${w.teacher}` : ""}</Text>
                            <Text v="title3">{w.title}</Text>
                          </View>
                          <Pill tone={w.dueOn === today ? "warning" : "brand"} label={w.dueOn === today ? "Due today" : `Due ${formatBs(w.dueOn, "short")}`} style={{ alignSelf: "flex-start" }} />
                        </View>
                        {w.body ? <Text v="body2" selectable>{w.body}</Text> : null}
                        <FileLinks files={w.attachments} />
                      </Card>
                    ))}
                  </View>
                ) : (
                  <Empty card module="homework" title="All caught up" body="No homework is due for this class." />
                )}
                {d.staff && <Button label="Assign homework" icon="plus" variant="secondary" onPress={() => go("/app/homework")} />}
                {d.past.length > 0 && (
                  <Section title="Recently due">
                    <Group>
                      {d.past.map((w, i) => <Row key={w.id} title={w.title} subtitle={`${w.subject} · ${formatBs(w.dueOn, "short")}`} last={i === d.past.length - 1} />)}
                    </Group>
                  </Section>
                )}
              </>
            )}
            {tab === "subjects" &&
              (d.subjects.length ? (
                <Group>
                  {d.subjects.map((x, i) => <Row key={x.id} title={x.name} subtitle={x.teacher ?? "No teacher assigned"} icon="book" last={i === d.subjects.length - 1} />)}
                </Group>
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
