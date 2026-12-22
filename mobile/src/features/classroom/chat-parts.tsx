import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, TextInput, View, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { openUrl } from "~/lib/files";
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Upload } from "~/lib/rpc";
import { Avatar, EASE_OUT, Icon, Press, Text, themed, type, useColors } from "~/ui";
import { PollOption } from "./post";
import { useVote, type PollData } from "./vote";

export type ChatMessage = {
  id: string;
  body: string;
  authorId: string | null;
  authorName: string;
  authorGender?: "male" | "female" | "other" | null;
  fromStaff: boolean;
  mine: boolean;
  at: string;
  attachments: { name: string; image: boolean; url: string | null }[];
  poll: (PollData & { postId: string }) | null;
  local?: { uploads: Upload[] };
};

export function Appear({ animate, mine, children }: { animate: boolean; mine: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [entering] = useState(animate && !reduced);
  return entering ? <Pop mine={mine}>{children}</Pop> : <View>{children}</View>;
}

function Pop({ mine, children }: { mine: boolean; children: ReactNode }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withSpring(1, { damping: 16, stiffness: 220, mass: 0.8 }));
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.get() * 1.6),
    transform: [{ translateY: (1 - t.get()) * 18 }, { scale: 0.9 + t.get() * 0.1 }],
  }));
  return <Animated.View style={[{ transformOrigin: mine ? "bottom right" : "bottom left" }, style]}>{children}</Animated.View>;
}

function Poll({ body, poll, tail }: { body: string; poll: NonNullable<ChatMessage["poll"]>; tail: ViewStyle }) {
  const s = useStyles();
  const vote = useVote();
  const voted = poll.choices.length > 0;
  return (
    <View style={[s.poll, tail]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="chart" size={16} color="textSecondary" />
        <Text v="label3" color="textSecondary">Poll</Text>
      </View>
      <Text v="title3">{body}</Text>
      <View style={{ gap: 8 }}>
        {poll.options.map((o, i) => (
          <PollOption key={i} label={o.label} votes={o.votes} total={poll.total} chosen={poll.choices.includes(i)} shown={voted} multi={poll.multi} onPress={() => vote.mutate({ postId: poll.postId, choice: i })} />
        ))}
      </View>
      <Text v="label3" color="textTertiary">{poll.total} {poll.total === 1 ? "vote" : "votes"} · {poll.multi ? "Select all that apply" : voted ? "Tap another to change" : "Tap to vote"}</Text>
    </View>
  );
}

export function Bubble({ m, first, last, sending }: { m: ChatMessage; first: boolean; last: boolean; sending?: boolean }) {
  const s = useStyles();
  const tail = m.mine ? { borderTopRightRadius: first ? 22 : 8, borderBottomRightRadius: last ? 22 : 8 } : { borderTopLeftRadius: first ? 22 : 8, borderBottomLeftRadius: last ? 22 : 8 };
  const tone = m.mine ? s.mine : m.fromStaff ? s.staff : s.theirs;
  const text = m.mine ? "onInk" : "textPrimary";
  const images = m.attachments.filter((a) => a.image);
  const files = m.attachments.filter((a) => !a.image);
  const placeholders = (m.local?.uploads ?? []).filter((u) => u.type.startsWith("image/"));
  const local = m.attachments.length ? [] : m.local?.uploads ?? [];
  return (
    <View style={[s.row, m.mine && s.rowMine, { marginTop: first ? 12 : 2 }]}>
      {!m.mine && <View style={s.avatarSlot}>{last ? <Avatar name={m.authorName} gender={m.authorGender} size={32} /> : null}</View>}
      <View style={[s.column, m.mine && { alignItems: "flex-end" }, sending && { opacity: 0.6 }]}>
        {first && !m.mine ? (
          <View style={s.name}>
            <Text v="label3" color={m.fromStaff ? "textPrimary" : "textTertiary"} numberOfLines={1}>{m.authorName}</Text>
            {m.fromStaff ? <View style={s.teacher}><Text v="label3" color="brandText">Teacher</Text></View> : null}
          </View>
        ) : null}
        {(images.length > 0 || local.some((u) => u.type.startsWith("image/"))) && (
          <View style={[s.images, m.mine && { justifyContent: "flex-end" }]}>
            {images.map((a, i) => (
              <Press key={i} onPress={() => openUrl(a.url)} accessibilityLabel={`Open image ${a.name}`} scaleTo={0.97}>
                <Image source={photo(a.url)} placeholder={placeholders[i]?.uri} placeholderContentFit="cover" style={[s.image, images.length > 1 && s.imageSmall]} contentFit="cover" transition={placeholders[i] ? 0 : 180} />
              </Press>
            ))}
            {local.filter((u) => u.type.startsWith("image/")).map((u) => <Image key={u.uri} source={u.uri} style={[s.image, local.length > 1 && s.imageSmall]} contentFit="cover" />)}
          </View>
        )}
        {[...files.map((f) => ({ name: f.name, url: f.url })), ...local.filter((u) => !u.type.startsWith("image/")).map((u) => ({ name: u.name, url: null }))].map((f, i) => (
          <Press key={`${f.name}-${i}`} onPress={() => openUrl(f.url)} accessibilityLabel={`Open ${f.name}`} scaleTo={0.98} style={[s.bubble, tone, tail, s.file]}>
            <Icon name="file" size={20} color={m.mine ? "onInk" : "textPrimary"} />
            <Text v="label2" color={text} numberOfLines={1} style={{ flexShrink: 1 }}>{f.name}</Text>
          </Press>
        ))}
        {m.poll ? (
          <Poll body={m.body} poll={m.poll} tail={tail} />
        ) : m.body ? (
          <View style={[s.bubble, tone, tail]}>
            <Text v="body2" color={text} selectable>{m.body}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function DayLabel({ label }: { label: string }) {
  const s = useStyles();
  return (
    <View style={s.day} accessibilityRole="header">
      <Text v="label3" color="textTertiary">{label}</Text>
    </View>
  );
}

export function Composer({ onSend, onAttach, uploads, onRemove, placeholder = "Message" }: { onSend: (body: string) => void; onAttach: () => void; uploads: Upload[]; onRemove: (uri: string) => void; placeholder?: string }) {
  const s = useStyles();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { progress } = useReanimatedKeyboardAnimation();
  const [body, setBody] = useState("");
  const [faded, setFaded] = useState(false);
  const ready = body.trim().length > 0 || uploads.length > 0;
  const shown = useSharedValue(ready ? 1 : 0);
  useEffect(() => {
    shown.set(reduced ? (ready ? 1 : 0) : withTiming(ready ? 1 : 0, { duration: 160, easing: EASE_OUT }));
  }, [ready, reduced, shown]);
  const pad = useAnimatedStyle(() => ({ paddingBottom: 10 + insets.bottom * (1 - progress.get()) }));
  const action = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(shown.get(), [0, 1], [c.bg, c.brand]),
    borderColor: interpolateColor(shown.get(), [0, 1], [c.borderSubtle, c.brand]),
  }));
  const plusIcon = useAnimatedStyle(() => ({ opacity: 1 - shown.get(), transform: [{ rotate: `${interpolate(shown.get(), [0, 1], [0, 90])}deg` }, { scale: interpolate(shown.get(), [0, 1], [1, 0.5]) }] }));
  const sendIcon = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ rotate: `${interpolate(shown.get(), [0, 1], [-90, 0])}deg` }, { scale: interpolate(shown.get(), [0, 1], [0.5, 1]) }] }));
  const submit = () => {
    if (!ready) return;
    onSend(body.trim());
    setBody("");
  };
  return (
    <Animated.View style={[s.composer, pad]}>
      {uploads.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tray} keyboardShouldPersistTaps="handled">
          {uploads.map((u) => (
            <View key={u.uri} style={s.thumb}>
              {u.type.startsWith("image/") ? (
                <Image source={u.uri} style={s.thumbImage} contentFit="cover" />
              ) : (
                <View style={s.thumbFile}>
                  <Icon name="file" size={20} color="textSecondary" />
                  <Text v="label3" color="textSecondary" numberOfLines={1}>{u.name}</Text>
                </View>
              )}
              <Press onPress={() => onRemove(u.uri)} accessibilityLabel={`Remove ${u.name}`} style={s.thumbX} hitSlop={8}>
                <Icon name="x" size={14} color="onInk" />
              </Press>
            </View>
          ))}
        </ScrollView>
      )}
      <View style={s.bar}>
        <View style={s.pill}>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={placeholder}
            placeholderTextColor={c.textTertiary}
            multiline
            accessibilityLabel="Message"
            style={[type.body2, s.input]}
            maxLength={2000}
            onScroll={(e) => setFaded(e.nativeEvent.contentOffset.y > 2)}
            onContentSizeChange={(e) => e.nativeEvent.contentSize.height <= INPUT_MAX && faded && setFaded(false)}
          />
          {faded && (
            <Svg pointerEvents="none" width="100%" height={18} style={s.fade}>
              <Defs>
                <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={c.bg} stopOpacity={1} />
                  <Stop offset="1" stopColor={c.bg} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height={18} fill="url(#fade)" />
            </Svg>
          )}
        </View>
        <Animated.View style={[s.action, action]}>
          <Press onPress={ready ? submit : onAttach} accessibilityLabel={ready ? "Send" : "Add photo, file or poll"} style={s.actionPress} scaleTo={0.9}>
            <Animated.View style={[s.iconLayer, plusIcon]}>
              <Icon name="plus" size={22} color="textPrimary" />
            </Animated.View>
            <Animated.View style={[s.iconLayer, sendIcon]}>
              <Icon name="send" size={20} color="onInk" />
            </Animated.View>
          </Press>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const INPUT_MAX = 132;

const useStyles = themed((c) => ({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 12 },
  rowMine: { justifyContent: "flex-end" },
  avatarSlot: { width: 32 },
  column: { maxWidth: "78%", gap: 2, alignItems: "flex-start" },
  name: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 14, marginBottom: 4 },
  teacher: { paddingHorizontal: 8, height: 20, borderRadius: 10, justifyContent: "center", backgroundColor: c.brandTint },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22 },
  mine: { backgroundColor: c.inkFill },
  staff: { backgroundColor: c.brandTint, borderWidth: 1, borderColor: c.brandTint },
  theirs: { backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle },
  file: { flexDirection: "row", alignItems: "center", gap: 8 },
  images: { flexDirection: "row", flexWrap: "wrap", gap: 4, maxWidth: 248 },
  image: { width: 220, height: 220, borderRadius: 18, backgroundColor: c.bgSecondary },
  imageSmall: { width: 120, height: 120 },
  poll: { width: 264, padding: 16, gap: 12, borderRadius: 22, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle },
  day: { alignSelf: "center", marginTop: 20, marginBottom: 8, paddingHorizontal: 14, height: 28, borderRadius: 14, justifyContent: "center", backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle },
  composer: { paddingTop: 10, paddingHorizontal: 12, backgroundColor: c.bgCanvas, gap: 8, borderTopWidth: 1, borderTopColor: c.borderSubtle },
  tray: { gap: 8, paddingHorizontal: 4 },
  thumb: { width: 64, height: 64 },
  thumbImage: { width: 64, height: 64, borderRadius: 14 },
  thumbFile: { width: 64, height: 64, borderRadius: 14, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle, alignItems: "center", justifyContent: "center", gap: 4, padding: 6 },
  thumbX: { position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: c.inkFill, alignItems: "center", justifyContent: "center" },
  bar: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  action: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, overflow: "hidden" },
  actionPress: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  iconLayer: { position: "absolute" },
  pill: { flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle, paddingHorizontal: 16, justifyContent: "center", overflow: "hidden" },
  input: { color: c.textPrimary, fontSize: 16, lineHeight: 22, minHeight: 42, maxHeight: INPUT_MAX, paddingTop: 10, paddingBottom: 10, paddingHorizontal: 0, includeFontPadding: false, textAlignVertical: "center" },
  fade: { position: "absolute", top: 0, left: 0, right: 0 },
}));
