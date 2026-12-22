import { useState } from "react";
import { View } from "react-native";
import { formatBs, todayIso } from "@campus/core/bs";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Avatar, Button, Card, DateStamp, Empty, Enter, FactRow, FileLinks, Group, Page, Pill, Row, Section, Segmented, subjectHue, Text, useSheet } from "~/ui";
import { Composer } from "./composer";
import { PostCard } from "./post";

type Tab = "stream" | "work" | "subjects";

export function ClassView({ id }: { id: string }) {
  const q = useLoad("classroom.detail", { id }, { refetchInterval: 30_000 });
  const [tab, setTab] = useState<Tab>("stream");
  const compose = useSheet();
  const today = todayIso();
  return (
    <>
      <Page q={q} title={q.data?.label ?? "Class"}>
        {(d) => (
          <>
            <Enter i={0}>
              <Card style={{ gap: 20 }}>
                <FactRow
                  items={[
                    { label: "Students", value: d.students },
                    { label: "Subjects", value: d.subjects.length, onPress: () => setTab("subjects") },
                    { label: "Homework due", value: d.pending.length, onPress: () => setTab("work") },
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
                        <Card>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                            <DateStamp iso={w.dueOn} hue={subjectHue(w.subject)} />
                            <View style={{ flex: 1, gap: 4 }}>
                              <Text v="label3" color="textTertiary" numberOfLines={1}>{w.subject}{w.teacher ? ` · ${w.teacher}` : ""}</Text>
                              <Text v="title3">{w.title}</Text>
                            </View>
                            {w.dueOn === today ? <Pill tone="warning" label="Due today" /> : null}
                          </View>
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
                      {d.past.map((w, i) => <Row key={w.id} title={w.title} subtitle={`${w.subject} · ${formatBs(w.dueOn, "short")}`} last={i === d.past.length - 1} />)}
                    </Group>
                  </Section>
                )}
              </>
            )}
            {tab === "subjects" &&
              (d.subjects.length ? (
                <Group>
                  {d.subjects.map((x, i) => (
                    <Row
                      key={x.id}
                      leading={x.teacher ? <Avatar name={x.teacher} size={36} /> : undefined}
                      title={x.name}
                      subtitle={x.teacher ?? "No teacher yet"}
                      onPress={() => go(`/app/classroom/${id}/chat?channel=${x.id}`)}
                      accessibilityLabel={`${x.name}, ${x.teacher ?? "no teacher assigned"}. Open channel`}
                      last={i === d.subjects.length - 1}
                    />
                  ))}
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
