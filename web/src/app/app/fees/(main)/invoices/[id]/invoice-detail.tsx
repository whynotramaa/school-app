"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banner, Button, Card, EmptyState, Icon, Select, StatusPill, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { formatBs } from "@campus/core/bs";
import { displayStatus, METHOD_LABEL, MONTH_OPTIONS, type InvoiceStatus } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { recordPayment, requestRefund, voidInvoice, voidPayment } from "../../../actions";

type Payment = { id: string; receiptNo: number; amount: number; method: keyof typeof METHOD_LABEL; reference: string | null; receivedOn: string; receivedBy: string | null; voided: boolean; voidReason: string | null };

type Props = {
  today: string;
  student: { id: string; name: string; admissionNo: string };
  invoice: { id: string; number: number; bsMonth: number; bsYear: number; issuedOn: string; dueOn: string; total: number; paid: number; status: InvoiceStatus; voidReason: string | null };
  lines: { id: string; label: string; amount: number; discount: number }[];
  payments: Payment[];
  refunds: { id: string; paymentId: string; amount: number; status: "waiting" | "approved" | "rejected" }[];
};

type Dialog = { kind: "pay" } | { kind: "voidInvoice" } | { kind: "voidPayment"; payment: Payment } | { kind: "refund"; payment: Payment };

export function InvoiceDetail({ today, student, invoice, lines, payments, refunds }: Props) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const status = displayStatus(invoice.status, invoice.dueOn, today);
  const balance = invoice.total - invoice.paid;
  const open = invoice.status !== "void";
  const close = (next: boolean) => !next && setDialog(null);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <Link href="/app/fees/invoices" className="label2 mb-4 inline-flex items-center gap-1.5 text-ink-3 transition-colors hover:text-ink">
          <Icon name="chevron-left" size={16} />
          Invoices
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 className="title1">Invoice {invoice.number}</h2>
            <p className="body2 mt-2 text-ink-2">
              <Link href={`/app/students/${student.id}`} className="text-brand-text hover:underline">{student.name}</Link> · {student.admissionNo} · {MONTH_OPTIONS[invoice.bsMonth - 1].label} {invoice.bsYear}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill status={status.pill}>{status.label}</StatusPill>
            {open && invoice.paid === 0 && <Button variant="secondary" onClick={() => setDialog({ kind: "voidInvoice" })}>Void invoice</Button>}
            {open && balance > 0 && <Button icon="wallet" onClick={() => setDialog({ kind: "pay" })}>Record payment</Button>}
          </div>
        </div>
      </div>

      {!open && <Banner tone="warning" title="This invoice is void">{invoice.voidReason}</Banner>}

      <div className="grid gap-5 sm:grid-cols-3">
        <Card><p className="label2 text-ink-3">Total</p><p className="moment1 mt-2">{formatPaisa(invoice.total)}</p></Card>
        <Card><p className="label2 text-ink-3">Paid</p><p className="moment1 mt-2">{formatPaisa(invoice.paid)}</p></Card>
        <Card><p className="label2 text-ink-3">Balance</p><p className="moment1 mt-2">{formatPaisa(open ? balance : 0)}</p></Card>
      </div>

      <section>
        <h3 className="title2 mb-5">Lines</h3>
        <div className="cp-card overflow-x-auto p-0">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line text-ink-3">
                <th className="label2 px-6 py-3 font-medium">Fee</th>
                <th className="label2 px-6 py-3 text-right font-medium">Amount</th>
                <th className="label2 px-6 py-3 text-right font-medium">Discount</th>
                <th className="label2 px-6 py-3 text-right font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id} className="border-b border-line last:border-b-0">
                  <td className="body2 px-6 py-3">{l.label}</td>
                  <td className="body2 cp-num px-6 py-3 text-right">{formatPaisa(l.amount)}</td>
                  <td className="body2 cp-num px-6 py-3 text-right text-ink-2">{l.discount ? `-${formatPaisa(l.discount)}` : "—"}</td>
                  <td className="body2 cp-num px-6 py-3 text-right">{formatPaisa(l.amount - l.discount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="body3 mt-3 text-ink-3">Issued {formatBs(invoice.issuedOn)} · Due {formatBs(invoice.dueOn)}</p>
      </section>

      <section>
        <h3 className="title2 mb-5">Payments</h3>
        {payments.length === 0 ? (
          <div className="cp-card">
            <EmptyState module="fees" title="No payments yet" body="Record cash, cheque or bank payments received at the counter. Each one gets a numbered receipt." action={open && balance > 0 ? <Button onClick={() => setDialog({ kind: "pay" })}>Record payment</Button> : undefined} />
          </div>
        ) : (
          <div className="cp-card flex flex-col p-0">
            {payments.map((p) => {
              const refunded = refunds.filter((r) => r.paymentId === p.id && r.status === "approved").reduce((t, r) => t + r.amount, 0);
              return (
                <div key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-6 py-4 last:border-b-0">
                  <div className="min-w-0 flex-1 basis-56">
                    <Link href={`/app/fees/receipts/${p.id}`} className="label1 hover:underline">Receipt {p.receiptNo}</Link>
                    <p className="body3 mt-1 text-ink-3">
                      {formatBs(p.receivedOn)} · {METHOD_LABEL[p.method]}{p.reference ? ` · ${p.reference}` : ""}{p.receivedBy ? ` · ${p.receivedBy}` : ""}
                    </p>
                    {p.voided && <p className="body3 mt-1 text-error-text">Void: {p.voidReason}</p>}
                    {refunded > 0 && <p className="body3 mt-1 text-ink-2">{formatPaisa(refunded)} refunded</p>}
                  </div>
                  <span className={`label1 cp-num ${p.voided ? "text-ink-3 line-through" : ""}`}>{formatPaisa(p.amount)}</span>
                  <RowMenu
                    label={`receipt ${p.receiptNo}`}
                    extra={[
                      { label: "View receipt", icon: "printer", onSelect: () => router.push(`/app/fees/receipts/${p.id}`) },
                      ...(p.voided ? [] : [
                        { label: "Request refund", icon: "arrow-left", onSelect: () => setDialog({ kind: "refund", payment: p }) },
                        { label: "Void payment", icon: "x-circle", onSelect: () => setDialog({ kind: "voidPayment", payment: p }) },
                      ]),
                    ]}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h3 className="title2 mb-5">Pay by QR</h3>
        <div className="cp-card flex flex-wrap items-center gap-6 p-6 sm:p-8">
          <div className="grid size-32 shrink-0 place-items-center rounded-xl border border-dashed border-line-2 bg-bg-secondary text-ink-3">
            <Icon name="wallet" size={32} />
          </div>
          <div className="min-w-0 flex-1 basis-64">
            <p className="label1">Fonepay QR</p>
            <p className="body2 mt-2 text-ink-2">QR payments turn on once the school connects its merchant account.</p>
          </div>
        </div>
      </section>

      {dialog?.kind === "pay" && (
        <FormDialog open onOpenChange={close} title="Record payment" description={`Balance ${formatPaisa(balance)}. A numbered receipt is issued on save.`} submitLabel="Save payment" success="Payment recorded" action={recordPayment} onDone={(r) => router.push(`/app/fees/receipts/${r.id}`)}>
          {(errors) => (
            <PaymentFields invoiceId={invoice.id} balance={balance} today={today} errors={errors} />
          )}
        </FormDialog>
      )}
      {dialog?.kind === "voidInvoice" && (
        <FormDialog open onOpenChange={close} title={`Void invoice ${invoice.number}`} description="The invoice stays on record and is marked void." submitLabel="Void invoice" success="Invoice voided" action={voidInvoice} onDone={() => router.refresh()}>
          {(errors) => <ReasonFields id={invoice.id} errors={errors} />}
        </FormDialog>
      )}
      {dialog?.kind === "voidPayment" && (
        <FormDialog open onOpenChange={close} title={`Void receipt ${dialog.payment.receiptNo}`} description="The receipt stays on record, marked void, and the invoice balance is recalculated." submitLabel="Void payment" success="Payment voided" action={voidPayment} onDone={() => router.refresh()}>
          {(errors) => <ReasonFields id={dialog.payment.id} errors={errors} />}
        </FormDialog>
      )}
      {dialog?.kind === "refund" && (
        <FormDialog open onOpenChange={close} title={`Refund on receipt ${dialog.payment.receiptNo}`} description="A principal or owner approves it before it counts." submitLabel="Request refund" success="Refund requested" action={requestRefund} onDone={() => router.push("/app/fees/refunds")}>
          {(errors) => (
            <>
              <input type="hidden" name="paymentId" value={dialog.payment.id} />
              <TextField name="amount" label="Amount in rupees" inputMode="decimal" defaultValue={String(dialog.payment.amount / 100)} error={errors.amount} required />
              <TextArea name="reason" label="Reason" rows={3} error={errors.reason} required />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}

function ReasonFields({ id, errors }: { id: string; errors: Record<string, string> }) {
  return (
    <>
      <input type="hidden" name="id" value={id} />
      <TextArea name="reason" label="Reason" rows={3} error={errors.reason} required autoFocus />
    </>
  );
}

function PaymentFields({ invoiceId, balance, today, errors }: { invoiceId: string; balance: number; today: string; errors: Record<string, string> }) {
  const [method, setMethod] = useState("cash");
  return (
    <>
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <TextField name="amount" label="Amount in rupees" inputMode="decimal" defaultValue={String(balance / 100)} error={errors.amount} required autoFocus />
      <Select name="method" label="Method" value={method} onChange={(e) => setMethod(e.target.value)} options={[{ value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" }, { value: "bank", label: "Bank deposit" }]} />
      {method !== "cash" && <TextField name="reference" label={method === "cheque" ? "Cheque number" : "Transaction reference"} placeholder={method === "cheque" ? "000123" : "FT26334XXXXX"} error={errors.reference} required />}
      <BsDateField name="receivedOn" label="Received on" defaultValue={today} error={errors.receivedOn} required />
    </>
  );
}
