import { useRef, useState } from "react";
import { FlatList, TextInput, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatBsDateTime } from "@campus/core/time";
import { TOPIC_LABEL } from "~/features/messages/topics";
import { useAct, useLoad } from "~/lib/query";
import { Button, ScreenBar, Icon, IconButton, Page, Press, Pill, Text, themed, useColors } from "~/ui";

const sentAt = (iso: string) => {
  const { date, time } = formatBsDateTime(iso);
  return `${date} ${time}`;
};

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("messages.thread", { id });
  const s = useStyles();
  const header = useHeaderHeight();
  const list = useRef<FlatList>(null);
  const toggle = useAct("messages.setThreadClosed", { success: "Conversation updated" });
  if (!q.data) return <Page q={q} title="Conversation">{() => null}</Page>;
  const { thread, messages } = q.data;
  return (
    <KeyboardAvoidingView style={s.page} behavior="padding" keyboardVerticalOffset={header}>
      <ScreenBar title={thread.student} headerRight={() => <IconButton icon={thread.closed ? "refresh" : "lock"} label={thread.closed ? "Reopen conversation" : "Close conversation"} onPress={() => toggle.run({ id, closed: !thread.closed })} />} />
      <FlatList
        ref={list}
        style={{ flex: 1 }}
        contentContainerStyle={s.list}
        data={messages}
        keyExtractor={(m) => m.id}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          <View style={s.head}>
            <Text v="title2" accessibilityRole="header">{thread.subject}</Text>
            <Text v="body3" color="textSecondary">{TOPIC_LABEL[thread.topic]} · {thread.guardian}{thread.teacher ? ` · ${thread.teacher}` : ""}</Text>
            {thread.closed && <Pill tone="neutral" label="Closed" style={{ alignSelf: "flex-start" }} />}
          </View>
        }
        renderItem={({ item: m }) => (
          <View style={[s.bubbleWrap, m.mine && s.mineWrap]} accessible accessibilityLabel={`${m.author}: ${m.body}`}>
            <View style={[s.bubble, m.mine ? s.mine : s.theirs]}>
              <Text v="body2" color={m.mine ? "onInk" : "textPrimary"} selectable>{m.body}</Text>
            </View>
            <Text v="label3" color="textTertiary">{m.author} · {sentAt(m.at)}</Text>
          </View>
        )}
      />
      <SafeAreaView edges={["bottom"]} style={s.composer}>
        {thread.closed ? (
          <Button label="Reopen to reply" variant="secondary" onPress={() => toggle.run({ id, closed: false })} block />
        ) : (
          <Reply threadId={id} />
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

function Reply({ threadId }: { threadId: string }) {
  const s = useStyles();
  const c = useColors();
  const [body, setBody] = useState("");
  const reply = useAct("messages.replyThread", { onSuccess: () => setBody("") });
  const send = () => body.trim() && !reply.pending && reply.run({ threadId, body });
  return (
    <View style={s.row}>
      <View style={s.pill}>
        <TextInput value={body} onChangeText={setBody} placeholder="Write a reply" placeholderTextColor={c.textTertiary} multiline accessibilityLabel="Reply" style={s.input} />
      </View>
      <Press onPress={send} accessibilityLabel="Send reply" style={[s.send, !body.trim() && s.sendIdle]} scaleTo={0.9}>
        <Icon name="send" size={20} color={body.trim() ? "onInk" : "textTertiary"} />
      </Press>
    </View>
  );
}

const useStyles = themed((c) => ({
  page: { flex: 1 },
  list: { padding: 16, gap: 16 },
  head: { gap: 8, marginBottom: 8 },
  bubbleWrap: { alignItems: "flex-start", gap: 4, maxWidth: "85%" },
  mineWrap: { alignSelf: "flex-end", alignItems: "flex-end" },
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18 },
  mine: { backgroundColor: c.brand, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: c.bg, borderWidth: 1, borderColor: c.borderSubtle, borderBottomLeftRadius: 6 },
  composer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, borderTopWidth: 1, borderTopColor: c.borderSubtle, backgroundColor: c.bg },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  pill: { flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: c.bgCanvas, borderWidth: 1, borderColor: c.borderSubtle, paddingHorizontal: 16, justifyContent: "center" },
  input: { color: c.textPrimary, fontSize: 16, lineHeight: 22, minHeight: 42, maxHeight: 132, paddingVertical: 10, paddingHorizontal: 0, includeFontPadding: false, textAlignVertical: "center" },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.brand },
  sendIdle: { backgroundColor: c.bgSecondary },
}));
