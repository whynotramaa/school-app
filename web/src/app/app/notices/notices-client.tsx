"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, Chip, DataTable, EmptyState, ProgressBar, SegmentedControl, StatusPill, Switch, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { formatBs } from "@campus/core/bs";
import type { AudienceOptions } from "@/server/audience";
import { AudiencePicker } from "./audience-picker";
import { exportNotices, publishNotice, sendEmergency } from "./actions";

type Row = { id: string; title: string; emergency: boolean; needsAck: boolean; publishedAt: string; scheduled: boolean; label: string; total: number; opened: number };

const TEMPLATES = [
  { key: "closure", label: "Closure", title: "School closed today", body: "The school is closed today. Please keep students at home. We will share an update about reopening as soon as we can." },
  { key: "bandh", label: "Strike or bandh", title: "Classes cancelled because of a strike", body: "Because of the strike announced today, classes are cancelled. Students already at school are supervised and will be released safely. Please confirm when you have picked up your child." },
  { key: "weather", label: "Weather", title: "Weather alert", body: "Severe weather is expected. Students will be released early and buses will leave on a revised schedule. Please confirm when your child is home safe." },
  { key: "earthquake", label: "Earthquake", title: "Earthquake: students are safe", body: "An earthquake was felt in our area. All students are in the open ground with their teachers and are safe. Please do not rush to school. We will confirm each pickup." },
];

export function NoticesClient({ rows, options, canPublish, canEmergency }: { rows: Row[]; options: AudienceOptions | null; canPublish: boolean; canEmergency: boolean }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "emergency" | "ack">("all");
  const [composing, setComposing] = useState(false);
  const [alerting, setAlerting] = useState(false);

  useEffect(() => {
    if (!canPublish) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setComposing(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canPublish]);

  const filtered = useMemo(() => rows.filter((r) => (filter === "emergency" ? r.emergency : filter === "ack" ? r.needsAck : true)), [rows, filter]);

  const dialogs = options && (
    <>
      <ComposeDialog open={composing} onOpenChange={setComposing} options={options} onDone={(id) => router.push(`/app/notices/${id}`)} />
      {canEmergency && <EmergencyDialog open={alerting} onOpenChange={setAlerting} options={options} onDone={(id) => router.push(`/app/notices/${id}`)} />}
    </>
  );

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState
          module="notices"
          title="No circulars yet"
          body={canPublish ? "Write a notice for the whole school, a grade, a section or a bus route. Parents get it by email and you see who opened it." : "Notices for staff and the whole school appear here."}
          action={canPublish ? <Button icon="plus" onClick={() => setComposing(true)}>New notice</Button> : undefined}
        />
        {dialogs}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Chip selected={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
        <Chip selected={filter === "emergency"} onClick={() => setFilter("emergency")}>Emergency</Chip>
        <Chip selected={filter === "ack"} onClick={() => setFilter("ack")}>Needs acknowledgement</Chip>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <ExportButton action={() => exportNotices(undefined)} filename="circulars" />
          {canEmergency && <Button variant="danger" icon="alert" onClick={() => setAlerting(true)}>Emergency</Button>}
          {canPublish && <Button icon="plus" onClick={() => setComposing(true)}>New notice</Button>}
        </div>
      </div>
      <DataTable
        rows={filtered}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/notices/${r.id}`)}
        columns={[
          {
            key: "title",
            label: "Notice",
            sortable: true,
            render: (r: Row) => (
              <span className="flex flex-wrap items-center gap-2">
                <span className="label1">{r.title}</span>
                {r.emergency && <StatusPill status="overdue">Emergency</StatusPill>}
                {r.scheduled && <StatusPill status="waiting">Scheduled</StatusPill>}
              </span>
            ),
          },
          { key: "label", label: "Audience" },
          { key: "publishedAt", label: "Published", sortable: true, render: (r: Row) => formatBs(r.publishedAt.slice(0, 10)) },
          {
            key: "opened",
            label: "Opened",
            width: 220,
            render: (r: Row) => (r.scheduled ? <span className="text-ink-3">Not sent yet</span> : <ProgressBar value={r.total ? (r.opened / r.total) * 100 : 0} valueLabel={`${r.opened} of ${r.total}`} showValue label="" />),
          },
        ]}
      />
      {dialogs}
    </div>
  );
}

function ComposeDialog({ open, onOpenChange, options, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; options: AudienceOptions; onDone: (id: string) => void }) {
  const [when, setWhen] = useState("now");
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="New notice" submitLabel={when === "now" ? "Publish" : "Schedule"} success="Notice queued" action={publishNotice} onDone={(r) => onDone(r.id)} wide>
      {(errors) => (
        <>
          <TextField name="title" label="Title" placeholder="Annual sports day" error={errors.title} required autoFocus />
          <TextArea name="body" label="Message" rows={6} error={errors.body} required />
          <AudiencePicker options={options} error={errors.audience} />
          <Switch name="needsAck" label="Ask people to acknowledge" />
          <SegmentedControl label="When" value={when} onChange={setWhen} options={[{ value: "now", label: "Publish now" }, { value: "later", label: "Schedule" }]} />
          <input type="hidden" name="when" value={when} />
          {when === "later" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <BsDateField name="publishOn" label="Day" error={errors.publishOn} />
              <TextField name="publishTime" type="time" label="Time" defaultValue="08:00" />
            </div>
          )}
        </>
      )}
    </FormDialog>
  );
}

function EmergencyDialog({ open, onOpenChange, options, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; options: AudienceOptions; onDone: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Emergency broadcast" description="This goes out immediately and asks everyone to check in." submitLabel="Send now" success="Emergency broadcast sent" action={sendEmergency} onDone={(r) => onDone(r.id)} wide>
      {(errors) => (
        <>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <Chip key={t.key} selected={title === t.title} onClick={() => { setTitle(t.title); setBody(t.body); }}>{t.label}</Chip>
            ))}
          </div>
          <TextField name="title" label="Headline" value={title} onChange={(e) => setTitle(e.target.value)} error={errors.title} required />
          <TextArea name="body" label="Message" rows={5} value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} required />
          <AudiencePicker options={options} error={errors.audience} />
          <Banner tone="info">Push and SMS are not connected yet. This goes out by email and shows in the app.</Banner>
        </>
      )}
    </FormDialog>
  );
}
