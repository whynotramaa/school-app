import { View } from "react-native";
import { useAct } from "~/lib/query";
import Animated, { useAnimatedStyle, withSpring, withTiming } from "react-native-reanimated";
import { Art, Avatar, Card, confirm, FileLinks, Icon, IconButton, Press, subjectArt, Text, themed } from "~/ui";
import { when } from "./when";
import { useVote, type PollData } from "./vote";

type Post = {
  id: string;
  kind: "update" | "material" | "question" | "poll";
  body: string;
  subject: string | null;
  authorName: string;
  at: string;
  canRemove: boolean;
  attachments: { name: string; url: string | null }[];
  poll: PollData | null;
};

const KIND: Record<Post["kind"], [string, string]> = {
  update: ["Update", "megaphone"],
  material: ["Material", "file"],
  question: ["Questions to prepare", "edit"],
  poll: ["Poll", "chart"],
};

export function PollOption({ label, votes, total, chosen, shown, multi, onPress }: { label: string; votes: number; total: number; chosen: boolean; shown: boolean; multi: boolean; onPress: () => void }) {
  const s = useStyles();
  const pct = total ? Math.round((votes / total) * 100) : 0;
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(`${(shown ? Math.max(pct, votes ? 4 : 0) : 0) - 100}%`, { duration: 350, dampingRatio: 1 }) }] }));
  const tick = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(chosen ? 1 : 0, { duration: 250, dampingRatio: 0.7 }) }], opacity: withTiming(chosen ? 1 : 0, { duration: 120 }) }));
  return (
    <Press onPress={onPress} scaleTo={0.98} accessibilityRole={multi ? "checkbox" : "radio"} accessibilityState={{ checked: chosen }} accessibilityLabel={shown ? `${label}, ${pct} percent` : label} style={[s.option, chosen && s.chosen]}>
      <Animated.View style={[s.fill, chosen && s.fillChosen, fill]} />
      <View style={s.optionRow}>
        <View style={[s.mark, multi ? s.square : s.round, chosen && s.markOn]}>
          <Animated.View style={tick}>
            <Icon name="check" size={14} color="onInk" />
          </Animated.View>
        </View>
        <Text v="label1" style={{ flex: 1 }} numberOfLines={3}>{label}</Text>
        {shown ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text v="label1" num color={chosen ? "brandText" : "textPrimary"}>{pct}%</Text>
            <Text v="label3" color="textTertiary" num>{votes}</Text>
          </View>
        ) : null}
      </View>
    </Press>
  );
}

export function PostCard({ post }: { post: Post }) {
  const s = useStyles();
  const vote = useVote();
  const remove = useAct("classroom.removePost", { success: "Post removed" });
  const [label, art] = KIND[post.kind];
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Avatar name={post.authorName} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text v="label1" numberOfLines={1}>{post.authorName}</Text>
          <Text v="label3" color="textTertiary" numberOfLines={1}>{post.subject ?? "Whole class"} · {when(post.at)}</Text>
        </View>
        {post.canRemove && <IconButton icon="trash" label="Remove post" color="textTertiary" onPress={() => confirm("Remove this post?", "The class will no longer see it.", "Remove", () => remove.run({ id: post.id }))} />}
      </View>
      <View style={s.kind}>
        <Art name={art} size={22} />
        <Text v="label3" color="textSecondary">{label}</Text>
        {post.subject ? <Art name={subjectArt(post.subject)} size={22} /> : null}
      </View>
      <Text v="body1" selectable>{post.body}</Text>
      {post.poll ? (
        <View style={{ gap: 8 }}>
          {post.poll.options.map((o, i) => (
            <PollOption key={i} label={o.label} votes={o.votes} total={post.poll!.total} chosen={post.poll!.choices.includes(i)} shown={post.poll!.choices.length > 0} multi={post.poll!.multi} onPress={() => vote.mutate({ postId: post.id, choice: i })} />
          ))}
          <Text v="label3" color="textTertiary">{post.poll.total} {post.poll.total === 1 ? "vote" : "votes"} · {post.poll.multi ? "Select all that apply" : post.poll.choices.length ? "Tap another to change" : "Vote to see results"}</Text>
        </View>
      ) : null}
      <FileLinks files={post.attachments} />
    </Card>
  );
}

const useStyles = themed((c) => ({
  kind: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, paddingLeft: 6, paddingRight: 12, height: 32, borderRadius: 16, backgroundColor: c.bgSecondary },
  option: { minHeight: 52, borderRadius: 16, borderWidth: 1.5, borderColor: c.borderSubtle, backgroundColor: c.bg, overflow: "hidden", justifyContent: "center" },
  chosen: { borderColor: c.brand },
  fill: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.bgSecondary },
  fillChosen: { backgroundColor: c.brandTint },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  mark: { width: 22, height: 22, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: c.borderIntense, backgroundColor: c.bg },
  round: { borderRadius: 11 },
  square: { borderRadius: 7 },
  markOn: { backgroundColor: c.brand, borderColor: c.brand },
}));
