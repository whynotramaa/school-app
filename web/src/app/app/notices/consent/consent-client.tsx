"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState, ProgressBar, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { formatBs } from "@campus/core/bs";
import type { AudienceOptions } from "@/server/audience";
import { createConsent } from "../actions";
import { AudiencePicker } from "../audience-picker";

type Row = { id: string; title: string; closesOn: string; label: string; total: number; yes: number; no: number };

export function ConsentClient({ rows, options }: { rows: Row[]; options: AudienceOptions }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  const dialog = (
    <FormDialog open={creating} onOpenChange={setCreating} title="New consent slip" submitLabel="Send slip" success="Consent slip sent" action={createConsent} onDone={(r) => router.push(`/app/notices/consent/${r.id}`)} wide>
      {(errors) => (
        <>
          <TextField name="title" label="Title" placeholder="Class 8 trip to Pokhara" error={errors.title} required autoFocus />
          <TextArea name="body" label="What guardians are agreeing to" rows={5} error={errors.body} required />
          <AudiencePicker options={options} defaultKind="grade" withStaff={false} error={errors.audience} />
          <BsDateField name="closesOn" label="Reply by" error={errors.closesOn} required />
        </>
      )}
    </FormDialog>
  );

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState module="events" title="No consent slips yet" body="Ask guardians to say yes or no to a trip or event. You see every reply per student." action={<Button icon="plus" onClick={() => setCreating(true)}>New consent slip</Button>} />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button icon="plus" onClick={() => setCreating(true)}>New consent slip</Button>
      </div>
      <DataTable
        rows={rows}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/notices/consent/${r.id}`)}
        columns={[
          { key: "title", label: "Slip", sortable: true, render: (r: Row) => <span className="label1">{r.title}</span> },
          { key: "label", label: "Audience" },
          { key: "closesOn", label: "Reply by", sortable: true, render: (r: Row) => formatBs(r.closesOn) },
          {
            key: "yes",
            label: "Replies",
            width: 240,
            render: (r: Row) => <ProgressBar value={r.total ? ((r.yes + r.no) / r.total) * 100 : 0} valueLabel={`${r.yes} yes, ${r.no} no of ${r.total}`} showValue label="" />,
          },
        ]}
      />
      {dialog}
    </div>
  );
}
