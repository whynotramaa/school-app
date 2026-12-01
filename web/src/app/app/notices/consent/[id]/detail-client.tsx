"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip, DataTable, Icon, SearchField, StatTile, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import type { consentDetail } from "@/server/consent";
import { exportConsent, recordConsent } from "../../actions";

type Detail = NonNullable<Awaited<ReturnType<typeof consentDetail>>>;
type Row = Detail["rows"][number];

const ANSWER = { yes: ["approved", "Yes"], no: ["rejected", "No"], none: ["waiting", "No reply"] } as const;

export function ConsentDetailClient({ form, rows }: { form: Detail["form"]; rows: Row[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | Row["answer"]>("all");
  const record = useAction(recordConsent, { success: "Reply recorded", onSuccess: () => router.refresh() });
  const count = (a: Row["answer"]) => rows.filter((r) => r.answer === a).length;
  const [query, setQuery] = useState("");
  const shown = useMemo(() => rows.filter((r) => (filter === "all" || r.answer === filter) && `${r.name} ${r.admissionNo}`.toLowerCase().includes(query.trim().toLowerCase())), [rows, filter, query]);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/app/notices/consent" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
          <Icon name="chevron-left" size={16} />
          All consent slips
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="title1">{form.title}</h2>
            <p className="body2 mt-2 text-ink-2">{form.label} · Reply by {formatBs(form.closesOn)}</p>
          </div>
          <ExportButton action={() => exportConsent({ id: form.id })} filename={`consent-${form.title}`} />
        </div>
        <div className="cp-card mt-6 whitespace-pre-wrap body1">{form.body}</div>
      </div>

      <section>
        <div className="mb-8 grid gap-5 sm:grid-cols-3">
          <StatTile label="Yes" value={count("yes")} module="attendance" />
          <StatTile label="No" value={count("no")} module="fees" />
          <StatTile label="No reply" value={count("none")} module="messages" />
        </div>
        <div className="mb-5"><SearchField placeholder="Search students" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-80" /></div>
        <div className="mb-5 flex flex-wrap gap-2">
          <Chip selected={filter === "all"} count={rows.length} onClick={() => setFilter("all")}>Everyone</Chip>
          <Chip selected={filter === "yes"} count={count("yes")} onClick={() => setFilter("yes")}>Yes</Chip>
          <Chip selected={filter === "no"} count={count("no")} onClick={() => setFilter("no")}>No</Chip>
          <Chip selected={filter === "none"} count={count("none")} onClick={() => setFilter("none")}>No reply</Chip>
        </div>
        <DataTable
          rows={shown}
          pageSize={25}
          columns={[
            { key: "name", label: "Student", sortable: true, render: (r: Row) => <span><span className="label1 block">{r.name}</span><span className="body3 text-ink-2">{r.admissionNo}</span></span> },
            { key: "section", label: "Section", sortable: true },
            { key: "answer", label: "Answer", render: (r: Row) => <StatusPill status={ANSWER[r.answer][0]}>{ANSWER[r.answer][1]}</StatusPill> },
            { key: "by", label: "Recorded by", render: (r: Row) => (r.by ? `${r.by}${r.at ? ` · ${formatBs(r.at.slice(0, 10))}` : ""}` : <span className="text-ink-3">—</span>) },
            {
              key: "actions",
              label: "On behalf of guardian",
              render: (r: Row) => (
                <span className="flex gap-2">
                  <Button size="sm" variant="secondary" loading={record.pending} onClick={() => record.run({ formId: form.id, studentId: r.id, agreed: "yes" })}>Yes</Button>
                  <Button size="sm" variant="secondary" loading={record.pending} onClick={() => record.run({ formId: form.id, studentId: r.id, agreed: "no" })}>No</Button>
                </span>
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
