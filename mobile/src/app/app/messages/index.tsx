import { useState } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { StudentPick } from "~/features/messages/student-pick";
import { TOPIC_LABEL } from "~/features/messages/topics";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Button, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, TextField, ToggleChip, useForm, useSheet } from "~/ui";

type Filter = "open" | "unread" | "closed" | "all";
type Data = NonNullable<ReturnType<typeof useLoad<"messages.inbox">>["data"]>;

export default function Inbox() {
  const q = useLoad("messages.inbox");
  const [filter, setFilter] = useState<Filter>("open");
  const compose = useSheet();
  return (
    <>
      <ListPage
        q={q}
        title="Messages"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            <IconButton icon="calendar" label="Parent meetings" onPress={() => go("/app/messages/ptm")} />
            <ExportButton action="messages.exportThreads" input={undefined} filename="messages" />
          </View>
        )}
        rows={(d) => d.threads.filter((t) => (filter === "all" ? true : filter === "closed" ? t.closed : filter === "unread" ? t.unread : !t.closed))}
        keyOf={(t) => t.id}
        search={(t) => `${t.subject} ${t.student} ${t.guardian}`}
        searchPlaceholder="Search messages"
        header={(d) => {
          const counts = { open: d.threads.filter((t) => !t.closed).length, unread: d.threads.filter((t) => t.unread).length, closed: d.threads.filter((t) => t.closed).length, all: d.threads.length };
          return (
            <>
              <Button label="New message" icon="edit" onPress={() => compose.show()} disabled={!d.students.length} block />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {([["open", "Open"], ["unread", "Unread"], ["closed", "Closed"], ["all", "All"]] as const).map(([v, l]) => <ToggleChip key={v} label={l} count={counts[v]} on={filter === v} onPress={() => setFilter(v)} />)}
              </View>
            </>
          );
        }}
        empty={<Empty module="messages" title="No conversations here" body="Message a guardian about their child. Replies arrive here." />}
        render={(t, last) => (
          <Row
            title={t.subject}
            subtitle={`${t.student} · ${t.guardian}`}
            meta={`${TOPIC_LABEL[t.topic]}${t.lastAt ? ` · ${formatBs(t.lastAt.slice(0, 10), "short")}` : ""}${t.lastBody ? ` · ${t.lastBody}` : ""}`}
            icon="message"
            iconColor={t.unread ? "brandText" : "textSecondary"}
            trailing={t.unread ? <Pill status="new" label="New reply" /> : t.closed ? <Pill tone="neutral" label="Closed" /> : undefined}
            onPress={() => go(`/app/messages/${t.id}`)}
            last={last}
          />
        )}
      />
      {q.data && <Compose open={compose.open} onClose={compose.close} d={q.data} />}
    </>
  );
}

function Compose({ open, onClose, d }: { open: boolean; onClose: () => void; d: Data }) {
  const first = d.students[0];
  const f = useForm({ sectionId: first?.sectionId ?? "", studentId: first?.id ?? "", guardianUserId: first?.guardians[0]?.userId ?? "", topic: "question" as keyof typeof TOPIC_LABEL, subject: "", body: "" });
  const guardians = d.students.find((p) => p.id === f.values.studentId)?.guardians ?? [];
  return (
    <FormSheet open={open} onClose={onClose} title="New message" description="The guardian gets an email and can reply from it." submitLabel="Send" success="Message sent" action="messages.startThread" input={() => ({ studentId: f.values.studentId, guardianUserId: f.values.guardianUserId, topic: f.values.topic, subject: f.values.subject, body: f.values.body })} onDone={(r) => { f.reset(); go(`/app/messages/${r.id}`); }}>
      {(errors) => (
        <>
          <StudentPick sections={d.sections} students={d.students} sectionId={f.values.sectionId} studentId={f.values.studentId} error={errors.studentId} onChange={(v) => f.setValues((x) => ({ ...x, ...v, guardianUserId: d.students.find((p) => p.id === v.studentId)?.guardians[0]?.userId ?? "" }))} />
          <Select label="Guardian" value={f.values.guardianUserId} options={guardians.map((g) => ({ value: g.userId, label: g.label }))} onChange={(v) => f.set("guardianUserId", v)} error={errors.guardianUserId} />
          <Select label="Topic" value={f.values.topic} options={Object.entries(TOPIC_LABEL).map(([value, label]) => ({ value, label }))} onChange={(v) => f.set("topic", v as keyof typeof TOPIC_LABEL)} />
          <TextField label="Subject" placeholder="Science project next week" {...f.text("subject")} error={errors.subject} required />
          <TextField label="Message" placeholder="Hello, I wanted to share how Aarav is doing in class." {...f.text("body")} multiline error={errors.body} required />
        </>
      )}
    </FormSheet>
  );
}
