import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { when } from "~/features/classroom/when";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Art, Avatar, Card, Empty, Enter, Halftone, Page, Pill, Press, Section, subjectArt, Text, themed, useColors, useWiggle } from "~/ui";

type Channel = { id: string; name: string; hint: string; mineToTeach: boolean; last: { authorName: string; text: string; at: string } | null };

function ChannelCard({ c, onPress }: { c: Channel; onPress: () => void }) {
  const w = useWiggle();
  return (
    <Press onPress={onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} scaleTo={0.98} accessibilityLabel={`${c.name} channel, ${c.last ? `${c.last.authorName}: ${c.last.text}` : c.hint}`}>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <Art name={subjectArt(c.name)} size={48} wiggle={w.value} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text v="label1" numberOfLines={1} style={{ flexShrink: 1 }}>{c.name}</Text>
            {c.mineToTeach ? <Pill tone="brand" label="You teach" /> : null}
          </View>
          <Text v="body3" color="textTertiary" numberOfLines={1}>{c.last ? `${c.last.authorName}: ${c.last.text}` : c.hint}</Text>
        </View>
        {c.last ? <Text v="label3" color="textTertiary">{when(c.last.at)}</Text> : null}
      </Card>
    </Press>
  );
}

export default function Channels() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("classroom.channels", { id }, { refetchInterval: 15_000 });
  const s = useStyles();
  const c = useColors();
  return (
    <Page q={q} title="Chats">
      {(d) => {
        const [main, ...subjects] = d.channels;
        const open = (channel: string) => go(`/app/classroom/${id}/chat?channel=${channel}`);
        return (
          <>
            <Enter i={0}>
              <Press onPress={() => open(main.id)} scaleTo={0.98} accessibilityLabel={`${main.name}, ${main.hint}`}>
                <Card style={{ overflow: "hidden", gap: 20 }}>
                  <Halftone color={c.brand} width={190} height={140} opacity={0.32} />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                    <Art name="message" size={56} pop />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text v="title1">{main.name}</Text>
                      <Text v="body3" color="textSecondary">{main.hint}</Text>
                    </View>
                  </View>
                  <View style={s.preview}>
                    {main.last ? <Avatar name={main.last.authorName} size={32} /> : <Art name="users" size={32} />}
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text v="label2" numberOfLines={1}>{main.last ? main.last.authorName : "No messages yet"}</Text>
                      <Text v="body3" color="textSecondary" numberOfLines={2}>{main.last ? main.last.text : "Say hello to the class."}</Text>
                    </View>
                    {main.last ? <Text v="label3" color="textTertiary">{when(main.last.at)}</Text> : null}
                  </View>
                </Card>
              </Press>
            </Enter>
            <Enter i={1}>
              <Section art="book" title="Subject channels" description="Each subject teacher posts in their own channel.">
                {subjects.length === 0 ? (
                  <Empty card module="academics" title="No subjects yet" body="Subjects appear once the school sets them for this grade." />
                ) : (
                  <View style={{ gap: 12 }}>
                    {subjects.map((ch) => <ChannelCard key={ch.id} c={ch} onPress={() => open(ch.id)} />)}
                  </View>
                )}
              </Section>
            </Enter>
          </>
        );
      }}
    </Page>
  );
}

const useStyles = themed((c) => ({
  preview: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.bgSecondary },
}));
