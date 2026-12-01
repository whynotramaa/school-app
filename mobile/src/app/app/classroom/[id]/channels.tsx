import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { when } from "~/features/classroom/when";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Page, Press, Text, themed, usePastel, Icon } from "~/ui";

export default function Channels() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("classroom.channels", { id }, { refetchInterval: 15_000 });
  const s = useStyles();
  const pastel = usePastel();
  return (
    <Page q={q} title="Chats" gap={24}>
      {(d) => {
        const [main, ...subjects] = d.channels;
        const open = (channel: string) => go(`/app/classroom/${id}/chat?channel=${channel}`);
        return (
          <>
            <Press onPress={() => open(main.id)} scaleTo={0.98} style={[s.main, { backgroundColor: pastel(0) }]} accessibilityLabel={`${main.name}, ${main.hint}`}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Icon name="users" size={24} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text v="title2">{main.name}</Text>
                  <Text v="body3" color="textSecondary">{main.hint}</Text>
                </View>
                {main.last ? <Text v="label3" color="textTertiary">{when(main.last.at)}</Text> : null}
              </View>
              <Text v="body2" color="textSecondary" numberOfLines={2}>{main.last ? `${main.last.authorName}: ${main.last.text}` : "No messages yet. Say hello to the class."}</Text>
            </Press>
            <View style={{ gap: 12 }}>
              <View style={{ gap: 4 }}>
                <Text v="title2" accessibilityRole="header">Subject channels</Text>
                <Text v="body3" color="textTertiary">Each subject teacher posts in their own channel.</Text>
              </View>
              {subjects.length === 0 ? (
                <Text v="body2" color="textTertiary">Subjects appear once the school sets them for this grade.</Text>
              ) : (
                <View style={s.group}>
                  {subjects.map((c, i) => (
                    <Press key={c.id} onPress={() => open(c.id)} scaleTo={1} style={[s.row, i > 0 && s.divided]} accessibilityLabel={`${c.name} channel, ${c.hint}`}>
                      <View style={[s.hash, { backgroundColor: pastel(i + 1) }]}>
                        <Text v="title3">#</Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                          <Text v="label1" numberOfLines={1} style={{ flexShrink: 1 }}>{c.name}</Text>
                          {c.mineToTeach ? <Text v="label3" color="brandText">You teach</Text> : null}
                        </View>
                        <Text v="body3" color="textTertiary" numberOfLines={1}>{c.last ? `${c.last.authorName}: ${c.last.text}` : c.hint}</Text>
                      </View>
                      {c.last ? <Text v="label3" color="textTertiary">{when(c.last.at)}</Text> : null}
                    </Press>
                  ))}
                </View>
              )}
            </View>
          </>
        );
      }}
    </Page>
  );
}

const useStyles = themed((c) => ({
  main: { borderRadius: 24, padding: 20, gap: 12 },
  group: { borderRadius: 24, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14, minHeight: 68 },
  divided: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
  hash: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
