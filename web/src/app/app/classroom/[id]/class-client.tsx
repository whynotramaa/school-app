"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, EmptyState, FileDrop, Icon, IconButton, SegmentedControl, Select, TextField } from "@/campus";
import { TextArea } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { Confirm } from "@/components/kit/confirm";
import { Dialog } from "@/components/kit/dialog";
import { formatBs, todayIso } from "@campus/core/bs";
import { formatBsDateTime } from "@campus/core/time";
import type { loadChannels, loadChat, loadClass } from "@/server/classroom";
import { chatPoll, post, refreshChat, removePost, send, vote } from "../actions";

type Data = Awaited<ReturnType<typeof loadClass>>;
type Post = Data["posts"][number];
type Message = Awaited<ReturnType<typeof loadChat>>["messages"][number];
type Kind = Post["kind"];

const KIND: Record<Kind, [string, string, number]> = {
  update: ["Update", "megaphone", 0],
  material: ["Material", "file", 1],
  question: ["Questions to prepare", "flag", 2],
  poll: ["Poll", "chart", 3],
};

const PROMPT: Record<Kind, [string, string]> = {
  update: ["Message", "Tomorrow's class moves to the science lab."],
  material: ["What is it?", "Chapter 5 notes and the worked examples."],
  question: ["Questions to prepare", "1. Define photosynthesis.\n2. Draw the parts of a leaf."],
  poll: ["Question", "Which day suits the revision class?"],
};

function when(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const t = formatBsDateTime(iso);
  return minutes < 60 * 20 ? t.time : `${t.date}, ${t.time}`;
}

const size = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

type Channel = Awaited<ReturnType<typeof loadChannels>>["channels"][number];

export function ClassClient({ data, chat, channels }: { data: Data; chat: Message[]; channels: Channel[] }) {
  const [tab, setTab] = useState("stream");
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-6">
        <SegmentedControl
          label="Classroom view"
          value={tab}
          onChange={setTab}
          options={[
            { value: "stream", label: "Stream" },
            { value: "work", label: data.pending.length ? `Work · ${data.pending.length}` : "Work" },
            { value: "subjects", label: "Subjects" },
          ]}
        />
        {tab === "stream" && (
          <>
            {data.staff && <Composer sectionId={data.id} subjects={data.postSubjects} />}
            {data.posts.length ? (
              data.posts.map((p) => <PostCard key={p.id} post={p} />)
            ) : (
              <div className="cp-card">
                <EmptyState module="homework" title="Nothing posted yet" body={data.staff ? "Share an update, study material, questions to prepare or a quick poll." : "Updates, materials and polls from your teachers show up here."} />
              </div>
            )}
          </>
        )}
        {tab === "work" && <Work data={data} />}
        {tab === "subjects" && (
          <div className="cp-card !p-0">
            {data.subjects.length ? (
              <ul className="divide-y divide-line">
                {data.subjects.map((s) => (
                  <li key={s.id} className="flex items-center gap-4 px-6 py-4">
                    <Icon name="book" size={20} />
                    <span className="label1 flex-1">{s.name}</span>
                    <span className="body3 text-ink-2">{s.teacher ?? "No teacher assigned"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState module="academics" title="No subjects yet" body="Subjects appear once the school sets them for this grade." />
            )}
          </div>
        )}
      </div>
      <Chat sectionId={data.id} initial={chat} channels={channels} />
    </div>
  );
}

function Composer({ sectionId, subjects }: { sectionId: string; subjects: { value: string; label: string }[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("update");
  const [subjectId, setSubjectId] = useState("");
  const [body, setBody] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [files, setFiles] = useState<File[]>([]);
  const { run, pending, errors } = useAction(post, {
    success: "Posted to the class",
    onSuccess: () => {
      setBody("");
      setOptions(["", ""]);
      setFiles([]);
      router.refresh();
    },
  });
  return (
    <form
      className="cp-card flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        run({ sectionId, subjectId, kind, body, options: kind === "poll" ? options.map((o) => o.trim()).filter(Boolean) : [], files: kind === "poll" ? [] : files });
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="title3">Post to the class</h2>
        <SegmentedControl label="Post type" value={kind} onChange={(v) => setKind(v as Kind)} options={(Object.keys(KIND) as Kind[]).map((k) => ({ value: k, label: k === "question" ? "Questions" : KIND[k][0] }))} />
      </div>
      {subjects.length > 0 && <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} options={[{ value: "", label: "Whole class" }, ...subjects]} error={errors.subjectId} />}
      <TextArea label={PROMPT[kind][0]} placeholder={PROMPT[kind][1]} value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} required />
      {kind === "poll" ? (
        <div className="flex flex-col gap-3">
          <span className="label2 text-ink-2">Options</span>
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <TextField className="flex-1" aria-label={`Option ${i + 1}`} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setOptions((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
              {options.length > 2 && <IconButton type="button" icon="x" label={`Remove option ${i + 1}`} onClick={() => setOptions((all) => all.filter((_, j) => j !== i))} />}
            </div>
          ))}
          {options.length < 6 && (
            <div>
              <Button type="button" variant="secondary" size="sm" icon="plus" onClick={() => setOptions((all) => [...all, ""])}>Add option</Button>
            </div>
          )}
          {errors.options && <p className="body3 text-error-text">{errors.options}</p>}
        </div>
      ) : (
        <>
          <FileDrop
            label="Add files"
            hint="PDF or images, up to 10 MB each"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            multiple
            files={files.map((f) => ({ name: f.name, size: size(f.size) }))}
            onFiles={(added) => setFiles((cur) => [...cur, ...added].slice(0, 5))}
            onRemove={(i) => setFiles((cur) => cur.filter((_, j) => j !== i))}
          />
          {errors.files && <p className="body3 text-error-text">{errors.files}</p>}
        </>
      )}
      <div>
        <Button type="submit" icon="send" loading={pending} disabled={!body.trim()}>{kind === "poll" ? "Start poll" : "Post"}</Button>
      </div>
    </form>
  );
}

function PostCard({ post: p }: { post: Post }) {
  const router = useRouter();
  const choose = useAction(vote, { onSuccess: () => router.refresh() });
  const remove = useAction(removePost, { success: "Post removed", onSuccess: () => router.refresh() });
  const [label, icon, tone] = KIND[p.kind];
  return (
    <article className="cp-card flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="label3 inline-flex h-7 items-center gap-1.5 rounded-full px-2.5" style={{ background: `var(--pastel-${tone})` }}>
          <Icon name={icon} size={16} />
          {label}
        </span>
        <span className="label3 flex-1 truncate text-ink-3">{p.subject ?? "Whole class"}</span>
        {p.canRemove && <Confirm title="Remove this post?" body="The class will no longer see it." confirmLabel="Remove" danger onConfirm={() => remove.run({ id: p.id })} trigger={(open) => <IconButton icon="trash" label="Remove post" onClick={open} />} />}
      </div>
      <p className="body1 whitespace-pre-wrap">{p.body}</p>
      {p.poll && (
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Poll options">
          {p.poll.options.map((o, i) => {
            const shown = p.poll!.choice !== null;
            const chosen = p.poll!.choice === i;
            const pct = p.poll!.total ? Math.round((o.votes / p.poll!.total) * 100) : 0;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={chosen}
                disabled={choose.pending}
                onClick={() => choose.run({ postId: p.id, choice: i })}
                className={`relative min-h-12 overflow-hidden rounded-2xl border text-left transition-colors ${chosen ? "border-brand" : "border-line hover:border-[var(--border-moderate)]"}`}
              >
                <span className="absolute inset-y-0 left-0 transition-[width] duration-500 ease-out" style={{ width: `${shown ? pct : 0}%`, background: chosen ? "var(--brand-tint)" : "var(--bg-secondary)" }} />
                <span className="relative flex items-center gap-2 px-4 py-3">
                  {chosen && <Icon name="check-circle" size={18} />}
                  <span className="label1 flex-1">{o.label}</span>
                  {shown && <span className="label2 tabular-nums text-ink-2">{pct}%</span>}
                </span>
              </button>
            );
          })}
          <span className="label3 text-ink-3">{p.poll.total} {p.poll.total === 1 ? "vote" : "votes"}{p.poll.choice === null ? " · Vote to see results" : ""}</span>
        </div>
      )}
      {p.attachments.some((a) => a.url) && (
        <ul className="flex flex-col gap-2">
          {p.attachments.filter((a) => a.url).map((a) => (
            <li key={a.url}>
              <a href={a.url!} target="_blank" rel="noreferrer" className="label2 inline-flex items-center gap-2 text-brand-text hover:underline">
                <Icon name="file" size={16} />
                {a.name}
              </a>
            </li>
          ))}
        </ul>
      )}
      <span className="label3 text-ink-3">{p.authorName} · {when(p.at)}</span>
    </article>
  );
}

function Work({ data }: { data: Data }) {
  const today = todayIso();
  return (
    <>
      {data.pending.length ? (
        data.pending.map((w) => (
          <article key={w.id} className="cp-card flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="label3 text-ink-3">{w.subject}{w.teacher ? ` · ${w.teacher}` : ""}</p>
                <h3 className="title3 mt-1">{w.title}</h3>
              </div>
              <span className={`label3 shrink-0 rounded-full px-2.5 py-1 ${w.dueOn === today ? "bg-[var(--warning-tint)] text-[var(--warning-text)]" : "bg-[var(--brand-tint)] text-brand-text"}`}>{w.dueOn === today ? "Due today" : `Due ${formatBs(w.dueOn, "short")}`}</span>
            </div>
            {w.body && <p className="body2 whitespace-pre-wrap">{w.body}</p>}
            {w.attachments.filter((a) => a.url).map((a) => (
              <a key={a.url} href={a.url!} target="_blank" rel="noreferrer" className="label2 inline-flex items-center gap-2 text-brand-text hover:underline">
                <Icon name="file" size={16} />
                {a.name}
              </a>
            ))}
          </article>
        ))
      ) : (
        <div className="cp-card">
          <EmptyState module="homework" title="All caught up" body="No homework is due for this class." />
        </div>
      )}
      {data.staff && (
        <div>
          <Link href="/app/homework" className="cp-btn cp-btn--secondary cp-btn--sm">Assign homework</Link>
        </div>
      )}
      {data.past.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="title3">Recently due</h2>
          <ul className="cp-card divide-y divide-line !p-0">
            {data.past.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-4 px-6 py-4">
                <span className="label1 min-w-0 truncate">{w.title}</span>
                <span className="body3 shrink-0 text-ink-2">{w.subject} · {formatBs(w.dueOn, "short")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Chat({ sectionId, initial, channels }: { sectionId: string; initial: Message[]; channels: Channel[] }) {
  const router = useRouter();
  const [channel, setChannel] = useState("class");
  const [canPost, setCanPost] = useState(true);
  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [polling, setPolling] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const seen = useRef(new Set(initial.map((m) => m.id)));

  const reload = async (target = channel) => {
    const result = await refreshChat({ sectionId, channel: target });
    if (result.ok && result.data.channel.id === target) {
      setMessages(result.data.messages);
      setCanPost(result.data.canPost);
    }
  };
  const switchTo = (next: string) => {
    if (next === channel) return;
    setChannel(next);
    setMessages([]);
    seen.current = new Set();
    void reload(next);
  };
  const subjectId = channel === "class" ? "" : channel;
  const current = channels.find((c) => c.id === channel);

  useEffect(() => {
    const timer = setInterval(() => !document.hidden && void reload(), 5000);
    return () => clearInterval(timer);
  });

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: seen.current.size ? "smooth" : "auto" });
    messages.forEach((m) => queueMicrotask(() => seen.current.add(m.id)));
  }, [messages]);

  const sender = useAction(send, {
    onSuccess: () => {
      setBody("");
      setFiles([]);
      void reload();
    },
  });
  const voter = useAction(vote, { onSuccess: () => void reload() });
  const ready = (body.trim() || files.length) && !sender.pending;
  const submit = () => ready && sender.run({ sectionId, subjectId, body: body.trim(), files });

  return (
    <aside className="cp-card flex flex-col !p-0 lg:sticky lg:top-6" aria-label="Class chat">
      <div className="flex flex-col gap-3 border-b border-line px-5 pt-4 pb-3">
        <div>
          <h2 className="title3">{current?.id === "class" ? "Class chat" : `# ${current?.name ?? ""}`}</h2>
          <p className="body3 mt-0.5 text-ink-2">{current?.hint}</p>
        </div>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="tablist" aria-label="Channels">
          {channels.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === channel}
              onClick={() => switchTo(c.id)}
              className={`label2 h-8 shrink-0 rounded-full px-3 transition-colors ${c.id === channel ? "bg-[var(--ink-fill)] text-[var(--on-ink)]" : "bg-[var(--bg-secondary)] text-ink-2 hover:text-ink"}`}
            >
              {c.id === "class" ? "Class" : `# ${c.name}`}
            </button>
          ))}
        </div>
      </div>
      <div ref={list} className="flex h-[30rem] flex-col overflow-y-auto px-3 py-4" aria-live="polite">
        {messages.length === 0 && <p className="body2 m-auto max-w-56 text-center text-ink-3">No messages yet. Say hello to the class.</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const joins = (a?: Message, b?: Message) => !!a && !!b && a.authorId === b.authorId && !a.poll && !b.poll && new Date(b.at).getTime() - new Date(a.at).getTime() < 180_000;
          const first = !joins(prev, m);
          const last = !joins(m, next);
          const fresh = !seen.current.has(m.id);
          const shape = m.mine
            ? { borderRadius: 20, borderTopRightRadius: first ? 20 : 6, borderBottomRightRadius: last ? 20 : 6 }
            : { borderRadius: 20, borderTopLeftRadius: first ? 20 : 6, borderBottomLeftRadius: last ? 20 : 6 };
          const tone = m.mine ? "bg-[var(--ink-fill)] text-[var(--on-ink)]" : m.fromStaff ? "bg-[var(--brand-tint)]" : "bg-[var(--bg-secondary)]";
          return (
            <div key={m.id} className={`flex flex-col ${m.mine ? "items-end" : "items-start"} ${first ? "mt-3" : "mt-0.5"} ${fresh ? "animate-in fade-in slide-in-from-bottom-2 zoom-in-95 duration-300" : ""}`}>
              {first && !m.mine && <span className={`label3 mb-1 ml-3 ${m.fromStaff ? "text-brand-text" : "text-ink-3"}`}>{m.authorName}{m.fromStaff ? " · Teacher" : ""}</span>}
              {m.attachments.filter((a) => a.image && a.url).map((a) => (
                <a key={a.url} href={a.url!} target="_blank" rel="noreferrer" className="mb-0.5 block overflow-hidden rounded-2xl">
                  <img src={a.url!} alt={a.name} className="block h-44 w-56 object-cover" />
                </a>
              ))}
              {m.attachments.filter((a) => !a.image && a.url).map((a) => (
                <a key={a.url} href={a.url!} target="_blank" rel="noreferrer" className={`label2 mb-0.5 inline-flex max-w-[78%] items-center gap-2 px-3.5 py-2.5 hover:underline ${tone}`} style={shape}>
                  <Icon name="file" size={16} />
                  <span className="truncate">{a.name}</span>
                </a>
              ))}
              {m.poll ? (
                <div className="flex w-72 max-w-[85%] flex-col gap-3 rounded-[20px] border border-line bg-[var(--bg)] p-4">
                  <span className="label3 inline-flex items-center gap-1.5 text-ink-2"><Icon name="chart" size={14} />Poll</span>
                  <p className="title3">{m.body}</p>
                  {m.poll.options.map((o, j) => {
                    const shown = m.poll!.choice !== null;
                    const chosen = m.poll!.choice === j;
                    const pct = m.poll!.total ? Math.round((o.votes / m.poll!.total) * 100) : 0;
                    return (
                      <button key={j} type="button" role="radio" aria-checked={chosen} disabled={voter.pending} onClick={() => voter.run({ postId: m.poll!.postId, choice: j })} className={`relative overflow-hidden rounded-xl border text-left ${chosen ? "border-brand" : "border-line hover:border-[var(--border-moderate)]"}`}>
                        <span className="absolute inset-y-0 left-0 transition-[width] duration-500 ease-out" style={{ width: `${shown ? pct : 0}%`, background: chosen ? "var(--brand-tint)" : "var(--bg-secondary)" }} />
                        <span className="relative flex items-center gap-2 px-3 py-2.5">
                          <span className="label2 flex-1">{o.label}</span>
                          {shown && <span className="label3 tabular-nums text-ink-2">{pct}%</span>}
                        </span>
                      </button>
                    );
                  })}
                  <span className="label3 text-ink-3">{m.poll.total} {m.poll.total === 1 ? "vote" : "votes"}{m.poll.choice === null ? " · Vote to see results" : ""}</span>
                </div>
              ) : m.body ? (
                <div className={`body2 max-w-[78%] whitespace-pre-wrap px-3.5 py-2.5 ${tone}`} style={shape}>{m.body}</div>
              ) : null}
              {last && <span className="label3 mx-3 mt-1 text-ink-3">{when(m.at)}</span>}
            </div>
          );
        })}
      </div>
      {canPost ? (
      <form
        className="flex flex-col gap-3 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <span key={i} className="label3 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--bg-secondary)] py-1 pr-1 pl-3">
                <span className="truncate">{f.name}</span>
                <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((all) => all.filter((_, j) => j !== i))} className="grid size-6 place-items-center rounded-full hover:bg-[var(--hover-tint)]"><Icon name="x" size={14} /></button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={picker} type="file" multiple hidden accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => { setFiles((cur) => [...cur, ...Array.from(e.target.files ?? [])].slice(0, 4)); e.target.value = ""; }} />
          <IconButton type="button" icon="upload" label="Attach files" onClick={() => picker.current?.click()} />
          <IconButton type="button" icon="chart" label="Start a poll" onClick={() => setPolling(true)} />
          <textarea
            aria-label="Message"
            placeholder="Message"
            rows={1}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            className="body2 max-h-32 min-h-10 flex-1 resize-none rounded-[20px] border border-line bg-[var(--bg)] px-4 py-2 outline-none focus:border-[var(--border-moderate)]"
          />
          <IconButton type="submit" icon="send" label="Send message" variant="filled" disabled={!ready} />
        </div>
        {sender.errors.body && <p className="body3 text-error-text">{sender.errors.body}</p>}
      </form>
      ) : (
        <p className="body3 flex items-center justify-center gap-2 border-t border-line p-4 text-ink-3"><Icon name="lock" size={16} />Only the {current?.name} teacher can post here</p>
      )}
      {polling && <PollDialog sectionId={sectionId} subjectId={subjectId} onClose={() => setPolling(false)} onDone={() => { setPolling(false); void reload(); router.refresh(); }} />}
    </aside>
  );
}

function PollDialog({ sectionId, subjectId, onClose, onDone }: { sectionId: string; subjectId: string; onClose: () => void; onDone: () => void }) {
  const [body, setBody] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const { run, pending, errors } = useAction(chatPoll, { success: "Poll sent", onSuccess: onDone });
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="New poll"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="poll-form" loading={pending}>Send poll</Button>
        </>
      }
    >
      <form id="poll-form" className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); run({ sectionId, subjectId, body, options: options.map((o) => o.trim()).filter(Boolean) }); }}>
        <TextField label="Question" placeholder="Which day suits the revision class?" value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} required autoFocus />
        <div className="flex flex-col gap-3">
          <span className="label2 text-ink-2">Options</span>
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <TextField className="flex-1" aria-label={`Option ${i + 1}`} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setOptions((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
              {options.length > 2 && <IconButton type="button" icon="x" label={`Remove option ${i + 1}`} onClick={() => setOptions((all) => all.filter((_, j) => j !== i))} />}
            </div>
          ))}
          {options.length < 6 && <div><Button type="button" variant="secondary" size="sm" icon="plus" onClick={() => setOptions((all) => [...all, ""])}>Add option</Button></div>}
          {errors.options && <p className="body3 text-error-text">{errors.options}</p>}
        </div>
      </form>
    </Dialog>
  );
}
