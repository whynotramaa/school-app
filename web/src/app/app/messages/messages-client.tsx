"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Card, Chip, DataTable, EmptyState, Select, Tag, TextField } from "@/campus";
import { TextArea } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { formatBs } from "@campus/core/bs";
import { exportThreads, startThread } from "./actions";

type Thread = { id: string; topic: "question" | "meeting" | "concern"; subject: string; closed: boolean; student: string; guardian: string; teacher: string | null; lastBody: string; lastAt: string | null; unread: boolean };
type Student = { id: string; name: string; sectionId: string; guardians: { userId: string; label: string }[] };

export const TOPIC_LABEL = { question: "Question", meeting: "Meeting request", concern: "Concern" } as const;
const TOPIC_TAG = { question: "messages", meeting: "events", concern: "attendance" } as const;
type Filter = "open" | "unread" | "closed" | "all";

export function MessagesClient({ threads, sections, students }: { threads: Thread[]; sections: { value: string; label: string }[]; students: Student[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("open");
  const [starting, setStarting] = useState(false);
  useNewShortcut(() => setStarting(true), students.length > 0);

  const shown = useMemo(
    () => threads.filter((t) => (filter === "all" ? true : filter === "closed" ? t.closed : filter === "unread" ? t.unread : !t.closed)),
    [threads, filter],
  );
  const counts = { open: threads.filter((t) => !t.closed).length, unread: threads.filter((t) => t.unread).length, closed: threads.filter((t) => t.closed).length, all: threads.length };

  const start = <Button icon="plus" onClick={() => setStarting(true)} disabled={students.length === 0}>New message</Button>;
  const dialog = starting && <StartDialog sections={sections} students={students} onClose={() => setStarting(false)} onDone={(id) => router.push(`/app/messages/${id}`)} />;

  if (threads.length === 0) {
    return (
      <Card>
        <EmptyState
          module="messages"
          title="No conversations yet"
          body={
            students.length === 0
              ? "No guardian in your sections has an app account yet, so messages can't be sent. Once guardians sign in to the Campus app, their questions arrive here."
              : "Questions, meeting requests and concerns from parents land here. You can also start a conversation with a guardian."
          }
          action={start}
        />
        {dialog}
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="body3 text-ink-3">School hours 8 am to 4 pm. Parents expect replies during these hours.</p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="cp-chips">
          {([["open", "Open"], ["unread", "Unread"], ["closed", "Closed"], ["all", "All"]] as const).map(([value, label]) => (
            <Chip key={value} selected={filter === value} count={counts[value]} onClick={() => setFilter(value)}>{label}</Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton action={() => exportThreads(undefined)} filename="messages" />
          {start}
        </div>
      </div>
      <DataTable
        rows={shown}
        pageSize={25}
        empty="No conversations in this view."
        onRowClick={(t: Thread) => router.push(`/app/messages/${t.id}`)}
        columns={[
          {
            key: "subject",
            label: "Conversation",
            sortable: true,
            render: (t: Thread) => (
              <span className="flex items-center gap-3">
                <Avatar name={t.guardian} size={32} />
                <span className="min-w-0">
                  <span className={`block truncate ${t.unread ? "label1" : "body2"}`}>{t.subject}</span>
                  <span className="body3 block max-w-md truncate text-ink-3">{t.lastBody}</span>
                </span>
              </span>
            ),
          },
          { key: "topic", label: "Topic", render: (t: Thread) => <Tag module={TOPIC_TAG[t.topic]}>{TOPIC_LABEL[t.topic]}</Tag> },
          { key: "student", label: "Student", sortable: true, render: (t: Thread) => <span><span className="block">{t.student}</span><span className="body3 text-ink-3">{t.guardian}</span></span> },
          { key: "lastAt", label: "Last message", sortable: true, render: (t: Thread) => <span className="body3 text-ink-2">{t.lastAt ? formatBs(t.lastAt.slice(0, 10), "short") : ""}</span> },
          { key: "unread", label: "", render: (t: Thread) => (t.unread ? <span className="label2 text-brand-text">New reply</span> : t.closed ? <span className="body3 text-ink-3">Closed</span> : null) },
        ]}
      />
      {dialog}
    </div>
  );
}

function StartDialog({ sections, students, onClose, onDone }: { sections: { value: string; label: string }[]; students: Student[]; onClose: () => void; onDone: (id: string) => void }) {
  const withAccounts = sections.filter((s) => students.some((p) => p.sectionId === s.value));
  const [sectionId, setSectionId] = useState(withAccounts[0]?.value ?? "");
  const inSection = students.filter((p) => p.sectionId === sectionId);
  const [studentId, setStudentId] = useState(inSection[0]?.id ?? "");
  const guardians = students.find((p) => p.id === studentId)?.guardians ?? [];

  return (
    <FormDialog open onOpenChange={(open) => !open && onClose()} title="New message" description="Only guardians with an app account are listed. They also get the message by email." submitLabel="Send message" success="Message sent" action={startThread} onDone={(r: { id: string }) => onDone(r.id)}>
      {(errors) => (
        <>
          <Select
            label="Section"
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setStudentId(students.find((p) => p.sectionId === e.target.value)?.id ?? "");
            }}
            options={withAccounts}
          />
          <input type="hidden" name="studentId" value={studentId} />
          <Select label="Student" value={studentId} onChange={(e) => setStudentId(e.target.value)} options={inSection.map((p) => ({ value: p.id, label: p.name }))} error={errors.studentId} />
          <Select key={studentId} name="guardianUserId" label="Guardian" options={guardians.map((g) => ({ value: g.userId, label: g.label }))} error={errors.guardianUserId} />
          <Select name="topic" label="Topic" defaultValue="question" options={Object.entries(TOPIC_LABEL).map(([value, label]) => ({ value, label }))} />
          <TextField name="subject" label="Subject" placeholder="Science project next week" error={errors.subject} required />
          <TextArea name="body" label="Message" placeholder="Hello, I wanted to share how Aarav is doing in class." error={errors.body} required />
        </>
      )}
    </FormDialog>
  );
}
