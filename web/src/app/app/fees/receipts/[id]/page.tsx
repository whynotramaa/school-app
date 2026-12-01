import type { Metadata } from "next";
import { formatAd, formatBs } from "@campus/core/bs";
import { amountInWords, METHOD_LABEL, MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { FINANCE } from "@campus/core/roles";
import { requireSchool } from "@/server/context";
import { loadReceipt } from "../../data";
import { PrintActions } from "./print-button";

export const metadata: Metadata = { title: "Receipt" };

const PRINT_CSS = `
@page { size: A5 landscape; margin: 10mm; }
@media print {
  .web > .fixed, .web > .sticky, .no-print { display: none !important; }
  .web { padding: 0 !important; background: #fff !important; }
  .web > div { padding: 0 !important; }
  main { border: 0 !important; box-shadow: none !important; border-radius: 0 !important; background: #fff !important; min-height: 0 !important; }
  .receipt { border: 0 !important; padding: 0 !important; max-width: none !important; color: #000 !important; }
}
`;

export default async function ReceiptPage({ params }: PageProps<"/app/fees/receipts/[id]">) {
  const ctx = await requireSchool(FINANCE);
  const { id } = await params;
  const { school, payment, invoice, student, lines, balance, receivedBy } = await loadReceipt(ctx, id);
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-7 sm:px-8 sm:py-9">
      <style>{PRINT_CSS}</style>
      <PrintActions back={`/app/fees/invoices/${invoice.id}`} />
      <article className="receipt relative rounded-2xl border border-line bg-bg p-6 text-ink sm:p-10">
        {payment.voided && (
          <p className="label1 mb-6 rounded-lg border border-line-2 px-4 py-3 text-error-text">Void. {payment.voidReason}</p>
        )}
        <header className="flex flex-wrap items-start gap-5 border-b border-line pb-6">
          {school.logoUrl && <img src={school.logoUrl} alt="" className="size-16 shrink-0 object-contain" />}
          <div className="min-w-0 flex-1">
            <h1 className="title1">{school.name}</h1>
            {school.address && <p className="body2 mt-1 text-ink-2">{school.address}</p>}
            <p className="body3 mt-1 text-ink-2">{[school.phone, school.email, school.panNo && `PAN ${school.panNo}`].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="text-right">
            <p className="label2 tracking-[0.06em] text-ink-3 uppercase">Fee receipt</p>
            <p className="moment2 cp-num mt-1">No. {payment.receiptNo}</p>
            <p className="body3 mt-1 text-ink-2">{formatBs(payment.receivedOn)}</p>
            <p className="body3 text-ink-3">{formatAd(payment.receivedOn)} AD</p>
          </div>
        </header>

        <dl className="grid gap-x-8 gap-y-4 border-b border-line py-6 sm:grid-cols-2">
          <Fact label="Received from" value={student.name} />
          <Fact label="Admission no." value={student.admissionNo} />
          <Fact label="Class" value={student.className ?? "—"} />
          <Fact label="Invoice" value={`${invoice.number}, ${MONTH_OPTIONS[invoice.bsMonth - 1].label} ${invoice.bsYear}`} />
          <Fact label="Method" value={`${METHOD_LABEL[payment.method]}${payment.reference ? `, ${payment.reference}` : ""}`} />
        </dl>

        <table className="w-full py-6 text-left">
          <thead>
            <tr className="text-ink-3">
              <th className="label2 py-3 font-medium">Particulars</th>
              <th className="label2 py-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-t border-line">
                <td className="body2 py-2.5">{l.label}{l.discount ? <span className="text-ink-3"> (discount {formatPaisa(l.discount)})</span> : null}</td>
                <td className="body2 cp-num py-2.5 text-right">{formatPaisa(l.amount - l.discount)}</td>
              </tr>
            ))}
            <tr className="border-t border-line-2">
              <td className="body2 py-2.5 text-ink-2">Invoice total</td>
              <td className="body2 cp-num py-2.5 text-right">{formatPaisa(invoice.total)}</td>
            </tr>
            <tr>
              <td className="label1 py-2.5">Amount received</td>
              <td className="label1 cp-num py-2.5 text-right">{formatPaisa(payment.amount)}</td>
            </tr>
            <tr>
              <td className="body2 py-2.5 text-ink-2">Balance after this receipt</td>
              <td className="body2 cp-num py-2.5 text-right">{formatPaisa(balance)}</td>
            </tr>
          </tbody>
        </table>

        <p className="body2 mt-4 border-t border-line pt-5">{amountInWords(payment.amount)}</p>

        <footer className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <p className="body3 text-ink-3">Received by {receivedBy ?? "the accounts office"}</p>
          <p className="body3 border-t border-line-2 pt-2 text-ink-2">Authorised signature</p>
        </footer>
      </article>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="label2 text-ink-3">{label}</dt>
      <dd className="body2 mt-1">{value}</dd>
    </div>
  );
}
