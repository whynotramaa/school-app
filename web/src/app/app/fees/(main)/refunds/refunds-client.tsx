"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Chip, DataTable, EmptyState, StatusPill, TextField } from "@/campus";
import { TextArea } from "@/components/kit/fields";
import { Confirm } from "@/components/kit/confirm";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { decideRefund, requestRefund } from "../../actions";

type Row = { id: string; amount: number; reason: string; status: "waiting" | "approved" | "rejected"; createdAt: string; receiptNo: number; invoiceId: string; student: string; requestedBy: string | null };

const LABEL = { waiting: "Waiting", approved: "Approved", rejected: "Rejected" } as const;

export function RefundsClient({ rows, canDecide }: { rows: Row[]; canDecide: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<Row["status"] | "all">("all");
  const [requesting, setRequesting] = useState(false);
  const decide = useAction(decideRefund, { success: "Decision saved", onSuccess: () => router.refresh() });
  const shown = rows.filter((r) => status === "all" || r.status === status);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="cp-chips">
          <Chip selected={status === "all"} count={rows.length} onClick={() => setStatus("all")}>All</Chip>
          {(Object.keys(LABEL) as Row["status"][]).map((s) => (
            <Chip key={s} selected={status === s} count={rows.filter((r) => r.status === s).length} onClick={() => setStatus(s)}>{LABEL[s]}</Chip>
          ))}
        </div>
        <Button icon="plus" onClick={() => setRequesting(true)}>Request refund</Button>
      </div>
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="fees" title="No refunds yet" body="Refunds are requested against a receipt and approved by the principal or owner." action={<Button onClick={() => setRequesting(true)}>Request refund</Button>} />
        </div>
      ) : (
        <DataTable
          rows={shown}
          pageSize={25}
          onRowClick={(r: Row) => router.push(`/app/fees/invoices/${r.invoiceId}`)}
          columns={[
            { key: "createdAt", label: "Requested", render: (r: Row) => formatBs(r.createdAt) },
            { key: "student", label: "Student", render: (r: Row) => <span className="label1">{r.student}</span> },
            { key: "receiptNo", label: "Receipt", render: (r: Row) => <span className="cp-num">{r.receiptNo}</span> },
            { key: "reason", label: "Reason" },
            { key: "requestedBy", label: "By" },
            { key: "amount", label: "Amount", align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.amount)}</span> },
            { key: "status", label: "Status", render: (r: Row) => <StatusPill status={r.status === "waiting" ? "waiting" : r.status === "approved" ? "approved" : "rejected"}>{LABEL[r.status]}</StatusPill> },
            {
              key: "decide",
              label: "",
              render: (r: Row) =>
                canDecide && r.status === "waiting" ? (
                  <span className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Confirm
                      title="Approve this refund?"
                      body={`${formatPaisa(r.amount)} on receipt ${r.receiptNo} will be taken off what ${r.student} has paid.`}
                      confirmLabel="Approve"
                      onConfirm={() => decide.run({ id: r.id, approve: true })}
                      trigger={(open) => <Button size="sm" onClick={open}>Approve</Button>}
                    />
                    <Confirm
                      title="Reject this refund?"
                      body="The request is closed and nothing changes on the invoice."
                      confirmLabel="Reject"
                      danger
                      onConfirm={() => decide.run({ id: r.id, approve: false })}
                      trigger={(open) => <Button size="sm" variant="secondary" onClick={open}>Reject</Button>}
                    />
                  </span>
                ) : null,
            },
          ]}
        />
      )}
      {requesting && (
        <FormDialog open onOpenChange={setRequesting} title="Request refund" description="A principal or owner approves it before it counts." submitLabel="Request refund" success="Refund requested" action={requestRefund} onDone={() => router.refresh()}>
          {(errors) => (
            <>
              <TextField name="receiptNo" label="Receipt number" inputMode="numeric" placeholder="1042" error={errors.receiptNo} required autoFocus />
              <TextField name="amount" label="Amount in rupees" inputMode="decimal" error={errors.amount} required />
              <TextArea name="reason" label="Reason" rows={3} error={errors.reason} required />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
