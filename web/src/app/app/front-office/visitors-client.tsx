"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState, TextField } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { BsDateField } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { checkInVisitor, checkOutVisitor, exportVisitors } from "./actions";

type Row = { id: string; name: string; phone: string | null; purpose: string; meeting: string | null; inAt: string; outAt: string | null };

export function VisitorsClient({ date, rows }: { date: string; rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useNewShortcut(() => setOpen(true));
  const checkOut = useAction(checkOutVisitor, { success: "Checked out" });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64">
          <BsDateField key={date} name="date" label="Date" defaultValue={date} required onChange={(iso) => router.push(`/app/front-office?date=${iso}`)} />
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <ExportButton action={() => exportVisitors({ date })} filename={`visitors-${date}`} />
          <Button icon="plus" onClick={() => setOpen(true)}>Check in</Button>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="events" title="No visitors on this day" body="Check visitors in at the gate. Press n to start." action={<Button icon="plus" onClick={() => setOpen(true)}>Check in</Button>} />
        </div>
      ) : (
        <DataTable
          rows={rows}
          pageSize={25}
          columns={[
            { key: "name", label: "Visitor", render: (r: Row) => <span><span className="label1 block">{r.name}</span>{r.phone && <span className="body3 cp-num text-ink-3">{r.phone}</span>}</span> },
            { key: "purpose", label: "Purpose" },
            { key: "meeting", label: "Person met", render: (r: Row) => r.meeting ?? <span className="text-ink-3">Not set</span> },
            { key: "inAt", label: "In", render: (r: Row) => <span className="cp-num">{r.inAt}</span> },
            {
              key: "outAt",
              label: "Out",
              render: (r: Row) =>
                r.outAt ? <span className="cp-num">{r.outAt}</span> : <Button size="sm" variant="secondary" onClick={() => checkOut.run({ id: r.id })}>Check out</Button>,
            },
          ]}
        />
      )}
      {open && (
        <FormDialog open onOpenChange={setOpen} title="Check in visitor" submitLabel="Check in" action={checkInVisitor} success="Visitor checked in" onDone={() => router.refresh()}>
          {(errors) => (
            <>
              <TextField name="name" label="Name" placeholder="Sita Sharma" error={errors.name} required autoFocus />
              <TextField name="phone" label="Phone" placeholder="98XXXXXXXX" inputMode="tel" error={errors.phone} />
              <TextField name="purpose" label="Purpose" placeholder="Fee enquiry" error={errors.purpose} required />
              <TextField name="meeting" label="Person met" placeholder="Principal" error={errors.meeting} />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
