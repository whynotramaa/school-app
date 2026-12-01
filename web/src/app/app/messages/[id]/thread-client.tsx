"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Icon, Tag } from "@/campus";
import { TextArea } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { formatTime } from "@campus/core/time";
import { replyThread, setThreadClosed } from "../actions";
import { TOPIC_LABEL } from "../messages-client";

type Thread = { id: string; topic: keyof typeof TOPIC_LABEL; subject: string; closed: boolean; student: string; guardian: string; teacher: string | null };
type Message = { id: string; mine: boolean; author: string; body: string; at: string };

const NEPAL_OFFSET_MS = 5.75 * 3_600_000;

export function ThreadClient({ thread, messages }: { thread: Thread; messages: Message[] }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const reply = useAction(replyThread, { onSuccess: () => { setBody(""); router.refresh(); } });
  const toggle = useAction(setThreadClosed, { success: thread.closed ? "Conversation reopened" : "Conversation closed", onSuccess: () => router.refresh() });

  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [messages.length]);

  const send = () => body.trim() && !reply.pending && reply.run({ threadId: thread.id, body });

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/app/messages" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 hover:text-ink">
          <Icon name="chevron-left" size={16} />
          All conversations
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-3">
              <Tag module="messages">{TOPIC_LABEL[thread.topic]}</Tag>
              {thread.closed && <span className="body3 text-ink-3">Closed</span>}
            </div>
            <h2 className="title1">{thread.subject}</h2>
            <p className="body2 mt-2 text-ink-2">{thread.guardian} about {thread.student}{thread.teacher ? ` · ${thread.teacher}` : ""}</p>
          </div>
          <Button variant="secondary" loading={toggle.pending} onClick={() => toggle.run({ id: thread.id, closed: !thread.closed })}>{thread.closed ? "Reopen" : "Close conversation"}</Button>
        </div>
      </div>

      <div className="cp-card flex flex-col gap-1 !p-0">
        <div className="cp-bubble-group max-h-[28rem] overflow-y-auto">
          {messages.map((m) => {
            const at = new Date(new Date(m.at).getTime() + NEPAL_OFFSET_MS).toISOString();
            return (
              <div key={m.id} className="flex flex-col gap-1">
                <div className={`cp-bubble ${m.mine ? "cp-bubble--me" : "cp-bubble--them"} whitespace-pre-wrap`}>{m.body}</div>
                <div className={`cp-bubble__meta ${m.mine ? "cp-bubble__meta--me self-end" : ""}`}>{m.mine ? "" : `${m.author} · `}{formatBs(at.slice(0, 10), "short")}, {formatTime(at.slice(11, 16))}</div>
              </div>
            );
          })}
          <div ref={end} />
        </div>
      </div>

      {thread.closed ? (
        <p className="body2 text-ink-2">This conversation is closed. Reopen it to reply.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <TextArea
            label="Reply"
            placeholder="Thank you for writing. I will check and get back to you today."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send();
              }
            }}
            hint="School hours 8 am to 4 pm. Ctrl or Cmd and Enter sends. The guardian also gets an email."
          />
          <div>
            <Button icon="send" loading={reply.pending} disabled={!body.trim()} onClick={send}>Send reply</Button>
          </div>
        </div>
      )}
    </div>
  );
}
