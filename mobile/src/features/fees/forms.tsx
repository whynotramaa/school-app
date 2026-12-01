import { todayIso } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { go } from "~/lib/navigation";
import { DateField, FormSheet, Select, TextField, useForm } from "~/ui";

const METHODS = [{ value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" }, { value: "bank", label: "Bank deposit" }];

export function PaymentSheet({ invoiceId, balance, onClose }: { invoiceId: string; balance: number; onClose: () => void }) {
  const f = useForm({ amount: String(balance / 100), method: "cash" as "cash" | "cheque" | "bank", reference: "", receivedOn: todayIso() });
  return (
    <FormSheet open onClose={onClose} title="Record payment" description={`Balance ${formatPaisa(balance)}. A numbered receipt is issued on save.`} submitLabel="Save payment" success="Payment recorded" action="fees.recordPayment" input={() => ({ invoiceId, ...f.values })} onDone={(r) => go(`/app/fees/receipts/${r.id}`)}>
      {(errors) => (
        <>
          <TextField label="Amount in rupees" keyboardType="decimal-pad" {...f.text("amount")} error={errors.amount} required />
          <Select label="Method" value={f.values.method} options={METHODS} onChange={(v) => f.set("method", v as "cash")} />
          {f.values.method !== "cash" && <TextField label={f.values.method === "cheque" ? "Cheque number" : "Transaction reference"} placeholder={f.values.method === "cheque" ? "000123" : "FT26334XXXXX"} {...f.text("reference")} error={errors.reference} required />}
          <DateField label="Received on" value={f.values.receivedOn} onChange={(v) => f.set("receivedOn", v)} error={errors.receivedOn} required />
        </>
      )}
    </FormSheet>
  );
}

export function ReasonSheet<N extends "fees.voidInvoice" | "fees.voidPayment">({ action, id, title, description, submitLabel, success, onClose }: { action: N; id: string; title: string; description: string; submitLabel: string; success: string; onClose: () => void }) {
  const f = useForm({ reason: "" });
  return (
    <FormSheet open onClose={onClose} danger title={title} description={description} submitLabel={submitLabel} success={success} action={action} input={() => ({ id, ...f.values })}>
      {(errors) => <TextField label="Reason" {...f.text("reason")} multiline error={errors.reason} required />}
    </FormSheet>
  );
}

export function RefundSheet({ paymentId, receiptNo, amount, onClose }: { paymentId?: string; receiptNo?: number; amount?: number; onClose: () => void }) {
  const f = useForm({ receiptNo: receiptNo ? String(receiptNo) : "", amount: amount ? String(amount / 100) : "", reason: "" });
  return (
    <FormSheet open onClose={onClose} title={receiptNo ? `Refund on receipt ${receiptNo}` : "Request refund"} description="A principal or owner approves it before it counts." submitLabel="Request refund" success="Refund requested" action="fees.requestRefund" input={() => ({ paymentId: paymentId ?? "", ...f.values })} onDone={() => go("/app/fees/refunds")}>
      {(errors) => (
        <>
          {!paymentId && <TextField label="Receipt number" keyboardType="number-pad" {...f.text("receiptNo")} error={errors.receiptNo} required />}
          <TextField label="Amount in rupees" keyboardType="decimal-pad" {...f.text("amount")} error={errors.amount} required />
          <TextField label="Reason" {...f.text("reason")} multiline error={errors.reason} required />
        </>
      )}
    </FormSheet>
  );
}
