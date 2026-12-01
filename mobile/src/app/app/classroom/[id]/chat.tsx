import { useMemo, useRef, useState } from "react";
import { FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useLocalSearchParams } from "expo-router";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { addDays, formatBs, todayIso } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { Appear, Bubble, Composer, DayLabel, type ChatMessage } from "~/features/classroom/chat-parts";
import { PollSheet } from "~/features/classroom/poll-sheet";
import { pickDocument, pickImage } from "~/lib/files";
import { useAct, useLoad } from "~/lib/query";
import { asFile, type Upload } from "~/lib/rpc";
import { Art, Empty, Halftone, Icon, Page, Press, ScreenBar, Sheet, subjectArt, surface, Text, themed, toast, useColors, useSheet, useWiggle } from "~/ui";

function ShareTile({ art, title, subtitle, onPress }: { art: string; title: string; subtitle: string; onPress: () => void }) {
  const s = useStyles();
  const w = useWiggle();
  return (
    <Press onPress={onPress} onPressIn={w.onPressIn} onPressOut={w.onPressOut} accessibilityLabel={`${title}, ${subtitle}`} style={s.share}>
      <Art name={art} size={44} wiggle={w.value} />
      <View style={{ gap: 2 }}>
        <Text v="label1">{title}</Text>
        <Text v="body3" color="textTertiary">{subtitle}</Text>
      </View>
    </Press>
  );
}

type Pending = ChatMessage & { realId?: string; known: Set<string> };
type Item = { key: string; day: string } | { key: string; m: ChatMessage; first: boolean; last: boolean; time: string | null; sending: boolean; animate: boolean };

const NEPAL = 5.75 * 3_600_000;
const local = (iso: string) => new Date(new Date(iso).getTime() + NEPAL).toISOString();

function dayLabel(date: string) {
  const today = todayIso();
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  return formatBs(date, "short");
}

const joins = (a?: ChatMessage, b?: ChatMessage) =>
  !!a && !!b && a.authorId === b.authorId && !a.poll && !b.poll && Math.abs(new Date(b.at).getTime() - new Date(a.at).getTime()) < 180_000 && local(a.at).slice(0, 10) === local(b.at).slice(0, 10);

export default function ClassChat() {
  const { id, channel = "class" } = useLocalSearchParams<{ id: string; channel?: string }>();
  const q = useLoad("classroom.chat", { id, channel }, { refetchInterval: 4000 });
  const s = useStyles();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const list = useRef<FlatList<Item>>(null);
  const atEnd = useRef(true);
  const seen = useRef<Set<string> | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [fresh, setFresh] = useState(0);
  const attach = useSheet();
  const poll = useSheet();
  const send = useAct("classroom.send", { quiet: true });
  const subjectId = channel === "class" ? "" : channel;
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, -keyboard.height.get()) }));

  const items = useMemo(() => {
    const real = q.data?.messages ?? [];
    if (q.data && !seen.current) seen.current = new Set(real.map((m) => m.id));
    const claimed = new Map<string, Pending>();
    for (const p of pending) {
      const match = real.find((m) => !claimed.has(m.id) && (p.realId ? m.id === p.realId : m.mine && m.body === p.body && !p.known.has(m.id)));
      if (match) claimed.set(match.id, p);
    }
    const done = new Set([...claimed.values()].map((p) => p.id));
    const all: ChatMessage[] = [...real.map((m) => { const p = claimed.get(m.id); return p ? { ...m, id: p.id, local: p.local } : m; }), ...pending.filter((p) => !done.has(p.id))];
    const out: Item[] = [];
    all.forEach((m, i) => {
      const prev = all[i - 1];
      const next = all[i + 1];
      const day = local(m.at).slice(0, 10);
      if (!prev || local(prev.at).slice(0, 10) !== day) out.push({ key: `day-${day}`, day: dayLabel(day) });
      const last = !joins(m, next);
      const sending = !!m.local && !done.has(m.id);
      out.push({ key: m.id, m, first: !joins(prev, m), last, time: last ? formatTime(local(m.at).slice(11, 16)) : null, sending, animate: sending || (!m.mine && !!seen.current && !seen.current.has(m.id)) });
    });
    return out;
  }, [q.data, pending]);

  if (!q.data) return <Page q={q} title="Chat">{() => null}</Page>;
  const { channel: room, canPost, label } = q.data;

  function onSend(body: string) {
    const files = uploads;
    const temp: Pending = { id: `local-${Date.now()}`, body, authorId: "me", authorName: "You", fromStaff: false, mine: true, at: new Date().toISOString(), attachments: [], poll: null, local: { uploads: files }, known: new Set(q.data?.messages.map((m) => m.id)) };
    setPending((p) => [...p, temp]);
    setUploads([]);
    atEnd.current = true;
    send.runAsync({ sectionId: id, subjectId, body, files: files.map(asFile) }).then(
      (res) => {
        setPending((p) => p.map((x) => (x.id === temp.id ? { ...x, realId: res.id } : x)));
        void q.refetch();
      },
      (error: Error) => {
        setPending((p) => p.filter((x) => x.id !== temp.id));
        setUploads(files);
        toast.error(error.message || "Couldn't send. Try again.");
      },
    );
  }

  async function add(kind: "photo" | "camera" | "file") {
    attach.close();
    const picked = kind === "file" ? [await pickDocument(["image/*", "application/pdf"])].flatMap((x) => (x ? [x] : [])) : await pickImage({ camera: kind === "camera", multiple: kind === "photo" });
    setUploads((u) => [...u, ...picked].slice(0, 4));
  }

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    atEnd.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 80;
    if (atEnd.current && fresh) setFresh(0);
  }

  function onGrow() {
    const real = q.data?.messages ?? [];
    if (atEnd.current) list.current?.scrollToEnd({ animated: !!seen.current && seen.current.size > 0 });
    else {
      const unseen = real.filter((m) => !m.mine && !seen.current?.has(m.id)).length;
      if (unseen) setFresh(unseen);
    }
    real.forEach((m) => seen.current?.add(m.id));
  }

  return (
    <View style={s.page}>
      <ScreenBar title={room.name} />
      <Animated.View style={[{ flex: 1 }, lift]}>
        <FlatList
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={s.list}
          data={items}
          keyExtractor={(i) => i.key}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={64}
          onContentSizeChange={onGrow}
          onLayout={() => atEnd.current && list.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            <View style={s.intro}>
              <Halftone color={c.brand} width={160} height={110} opacity={0.28} />
              <Art name={room.id === "class" ? "message" : subjectArt(room.name)} size={56} pop />
              <View style={{ flex: 1, gap: 4 }}>
                <Text v="title3">{room.name}</Text>
                <Text v="label3" color="textSecondary">{label}{room.teacher ? ` · ${room.teacher}` : ""}</Text>
                <Text v="body3" color="textTertiary">{room.id === "class" ? "Everyone in the class and their teachers can read and reply." : canPost ? "The subject teacher posts updates here. Ask questions and reply." : "Only this subject's teacher posts here."}</Text>
              </View>
            </View>
          }
          ListEmptyComponent={<Empty title="No messages yet" body={canPost ? "Start the conversation. Messages appear here for everyone in the channel." : "Messages from the teacher appear here."} icon="message" />}
          renderItem={({ item }) =>
            "day" in item ? (
              <DayLabel label={item.day} />
            ) : (
              <Appear animate={item.animate} mine={item.m.mine}>
                <Bubble m={item.m} first={item.first} last={item.last} sending={item.sending} />
                {item.time ? <Text v="label3" color="textTertiary" style={[s.time, item.m.mine ? s.timeMine : s.timeTheirs]}>{item.sending ? "Sending" : item.time}</Text> : null}
              </Appear>
            )
          }
        />
        {fresh > 0 && (
          <Press onPress={() => { atEnd.current = true; setFresh(0); list.current?.scrollToEnd({ animated: true }); }} style={s.fresh} accessibilityLabel={`${fresh} new messages. Jump to latest`}>
            <Icon name="chevron-down" size={16} color="onInk" />
            <Text v="label2" color="onInk">{fresh} new</Text>
          </Press>
        )}
        {canPost ? (
          <Composer onSend={onSend} onAttach={() => attach.show()} uploads={uploads} onRemove={(uri) => setUploads((u) => u.filter((x) => x.uri !== uri))} placeholder={room.id === "class" ? "Message the class" : `Message #${room.name}`} />
        ) : (
          <View style={[s.readonly, { paddingBottom: 12 + insets.bottom }]}>
            <Art name="lock" size={24} />
            <Text v="body3" color="textTertiary">Only the {room.name} teacher can post here</Text>
          </View>
        )}
      </Animated.View>
      <Sheet open={attach.open} onClose={attach.close} title="Share">
        <View style={s.shareGrid}>
          <ShareTile art="image" title="Photo" subtitle="From your gallery" onPress={() => add("photo")} />
          <ShareTile art="camera" title="Camera" subtitle="Take a photo" onPress={() => add("camera")} />
          <ShareTile art="file" title="Document" subtitle="PDF or image" onPress={() => add("file")} />
          <ShareTile art="chart" title="Poll" subtitle="Ask everyone" onPress={() => { attach.close(); poll.show(); }} />
        </View>
      </Sheet>
      {poll.open && <PollSheet sectionId={id} subjectId={subjectId} onClose={poll.close} />}
    </View>
  );
}

const useStyles = themed((c) => ({
  page: { flex: 1 },
  list: { flexGrow: 1, justifyContent: "flex-end", paddingTop: 16, paddingBottom: 16 },
  intro: { ...surface(c, 20), flexDirection: "row", alignItems: "center", gap: 16, padding: 16, marginHorizontal: 16, marginBottom: 8, overflow: "hidden" },
  shareGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  share: { ...surface(c, 20), flexBasis: "45%", flexGrow: 1, minHeight: 120, padding: 16, justifyContent: "space-between", gap: 12 },
  time: { marginTop: 4 },
  timeMine: { alignSelf: "flex-end", marginRight: 26 },
  timeTheirs: { marginLeft: 66 },
  fresh: { position: "absolute", alignSelf: "center", bottom: 88, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: c.inkFill },
  readonly: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.borderSubtle },
}));
