"use client";

import { useRouter } from "next/navigation";
import { DataTable, StatusPill } from "@/campus";
import { formatBs } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";

type Row = { id: string; receiptNo: number; receivedOn: string; student: string; method: string; amount: number; voided: boolean };

export function PaymentsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  return (
    <DataTable
      rows={rows}
      pageSize={25}
      onRowClick={(r: Row) => router.push(`/app/fees/receipts/${r.id}`)}
      columns={[
        { key: "receiptNo", label: "Receipt", render: (r: Row) => <span className="cp-num">{r.receiptNo}</span> },
        { key: "receivedOn", label: "Date", render: (r: Row) => formatBs(r.receivedOn) },
        { key: "student", label: "Student" },
        { key: "method", label: "Method" },
        { key: "status", label: "Status", render: (r: Row) => (r.voided ? <StatusPill status="rejected">Void</StatusPill> : <StatusPill status="paid">Received</StatusPill>) },
        { key: "amount", label: "Amount", align: "right", render: (r: Row) => <span className="cp-num">{formatPaisa(r.amount)}</span> },
      ]}
    />
  );
}
