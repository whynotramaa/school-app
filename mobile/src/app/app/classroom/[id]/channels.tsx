import { useLocalSearchParams } from "expo-router";
import { when } from "~/features/classroom/when";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Avatar, Empty, Enter, Group, HueBar, IconTile, Page, Pill, Row, Section, subjectHue, Text } from "~/ui";

type Channel = { id: string; name: string; hint: string; mineToTeach: boolean; last: { authorName: string; text: string; at: string } | null };

function ChannelRow({ c, room, last, onPress }: { c: Channel; room?: boolean; last: boolean; onPress: () => void }) {
  return (
    <Row
      leading={c.last ? <Avatar name={c.last.authorName} size={36} /> : room ? <IconTile icon="users" /> : <HueBar hue={subjectHue(c.name)} height={36} />}
      title={c.name}
      subtitle={c.last ? `${c.last.authorName}: ${c.last.text}` : c.hint}
      trailing={c.mineToTeach ? <Pill tone="brand" label="You teach" /> : c.last ? <Text v="label3" color="textTertiary">{when(c.last.at)}</Text> : undefined}
      chevron={false}
      onPress={onPress}
      last={last}
      accessibilityLabel={`${c.name} channel, ${c.last ? `${c.last.authorName}: ${c.last.text}` : c.hint}`}
    />
  );
}

export default function Channels() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("classroom.channels", { id }, { refetchInterval: 15_000 });
  return (
    <Page q={q} title="Chats">
      {(d) => {
        const [main, ...subjects] = d.channels;
        const open = (channel: string) => go(`/app/classroom/${id}/chat?channel=${channel}`);
        return (
          <>
            <Enter i={0}>
              <Group>
                <ChannelRow c={main} room last onPress={() => open(main.id)} />
              </Group>
            </Enter>
            <Enter i={1}>
              <Section title="Subjects" description="Each subject teacher posts in their own channel.">
                {subjects.length === 0 ? (
                  <Empty card module="academics" title="No subjects yet" body="Subjects appear once the school sets them for this grade." />
                ) : (
                  <Group>
                    {subjects.map((ch, i) => <ChannelRow key={ch.id} c={ch} last={i === subjects.length - 1} onPress={() => open(ch.id)} />)}
                  </Group>
                )}
              </Section>
            </Enter>
          </>
        );
      }}
    </Page>
  );
}
