"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Chip, DataTable, EmptyState, SearchField, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { TextArea } from "@/components/kit/fields";
import { RowMenu } from "@/components/kit/row-menu";
import { KINDS, KIND_OPTIONS, type CertificateKind } from "@campus/core/certificates";
import { exportCertificates, revokeCertificate } from "./actions";

type Row = { id: string; kind: CertificateKind; serial: string; student: string; admissionNo: string; issued: string; revoked: boolean };

export function RegisterClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<CertificateKind | "">("");
  const [status, setStatus] = useState<"" | "valid" | "revoked">("");
  const [revoking, setRevoking] = useState<Row | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) => (!kind || r.kind === kind) && (!status || r.revoked === (status === "revoked")) && (!q || r.student.toLowerCase().includes(q) || r.serial.toLowerCase().includes(q) || r.admissionNo.toLowerCase().includes(q)),
    );
  }, [rows, query, kind, status]);

  if (rows.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState module="academics" title="No certificates issued" body="Issue a character, transfer or bonafide certificate, or a marksheet copy." action={<Button icon="plus" onClick={() => router.push("/app/certificates/issue")}>Issue certificate</Button>} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <SearchField placeholder="Search student, admission no. or serial" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-64 flex-1" />
        <ExportButton action={() => exportCertificates({})} filename="certificates" />
        <Button icon="plus" onClick={() => router.push("/app/certificates/issue")}>Issue certificate</Button>
      </div>
      <div className="flex flex-col gap-3">
        <div className="cp-chips">
          <Chip selected={!kind} onClick={() => setKind("")}>All kinds</Chip>
          {KIND_OPTIONS.map((k) => (
            <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value as CertificateKind)}>{k.label}</Chip>
          ))}
        </div>
        <div className="cp-chips">
          <Chip selected={!status} onClick={() => setStatus("")}>Any status</Chip>
          <Chip selected={status === "valid"} onClick={() => setStatus("valid")}>Valid</Chip>
          <Chip selected={status === "revoked"} onClick={() => setStatus("revoked")}>Revoked</Chip>
        </div>
      </div>
      <DataTable
        rows={filtered}
        pageSize={25}
        onRowClick={(r: Row) => router.push(`/app/certificates/${r.id}/print`)}
        empty="No certificates match these filters."
        columns={[
          { key: "serial", label: "Serial", sortable: true, render: (r: Row) => <span className="label1 cp-num">{r.serial}</span> },
          { key: "kind", label: "Kind", render: (r: Row) => KINDS[r.kind].label },
          { key: "student", label: "Student", sortable: true, render: (r: Row) => <span><span className="label1 block">{r.student}</span><span className="body3 text-ink-3">{r.admissionNo}</span></span> },
          { key: "issued", label: "Issued" },
          { key: "revoked", label: "Status", render: (r: Row) => <StatusPill status={r.revoked ? "rejected" : "approved"}>{r.revoked ? "Revoked" : "Valid"}</StatusPill> },
          {
            key: "menu",
            label: "",
            width: 56,
            render: (r: Row) => (
              <RowMenu
                label={r.serial}
                extra={[
                  { label: "Open and print", icon: "printer", onSelect: () => router.push(`/app/certificates/${r.id}/print`) },
                  ...(r.revoked ? [] : [{ label: "Revoke", icon: "x", onSelect: () => setRevoking(r) }]),
                ]}
              />
            ),
          },
        ]}
      />
      {revoking && (
        <FormDialog open onOpenChange={(o) => !o && setRevoking(null)} title={`Revoke ${revoking.serial}`} description="The verification link will show this certificate as revoked." submitLabel="Revoke" action={revokeCertificate} success="Certificate revoked" onDone={() => router.refresh()}>
          {(errors) => (
            <>
              <input type="hidden" name="id" value={revoking.id} />
              <TextArea name="reason" label="Reason" placeholder="Issued with the wrong date of birth" error={errors.reason} required />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
