"use client";

import { useState } from "react";
import { Badge, Button, Checkbox, DataTable, EmptyState, Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { Section } from "@/components/kit/page";
import { TextArea } from "@/components/kit/fields";
import { formatPaisa } from "@campus/core/money";
import { addConcession, removeConcession } from "../../actions";

type Option = { value: string; label: string };
type Row = { id: string; student: string; studentId: string; headId: string | null; kind: "percent" | "amount"; value: number; reason: string; isScholarship: boolean };

export function ConcessionsClient({ heads, rows, students }: { heads: Option[]; rows: Row[]; students: Option[] }) {
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState("percent");
  const headName = (id: string | null) => heads.find((h) => h.value === id)?.label ?? "All heads";

  return (
    <Section
      title="Concessions"
      description="Discounts and scholarships per student. They apply to invoices generated from now on. Add sibling discounts here too."
      actions={<Button icon="plus" onClick={() => setAdding(true)}>Add concession</Button>}
    >
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="fees" title="No concessions this year" body="Add a percentage or fixed discount for a student, with the reason on record." action={<Button onClick={() => setAdding(true)}>Add concession</Button>} />
        </div>
      ) : (
        <DataTable
          rows={rows}
          pageSize={25}
          columns={[
            { key: "student", label: "Student", sortable: true, render: (r: Row) => <span className="label1">{r.student}</span> },
            { key: "head", label: "Applies to", render: (r: Row) => headName(r.headId) },
            { key: "value", label: "Discount", render: (r: Row) => <span className="cp-num">{r.kind === "percent" ? `${r.value}%` : formatPaisa(r.value)}</span> },
            { key: "reason", label: "Reason" },
            { key: "scholarship", label: "", render: (r: Row) => (r.isScholarship ? <Badge tone="brand">Scholarship</Badge> : null) },
            { key: "menu", label: "", width: 56, render: (r: Row) => <RowMenu label={`concession for ${r.student}`} remove={{ action: removeConcession, id: r.id, what: "Concession" }} /> },
          ]}
        />
      )}
      {adding && (
        <FormDialog open onOpenChange={setAdding} title="Add concession" description="Applies to invoices generated from now on." submitLabel="Add concession" success="Concession added" action={addConcession}>
          {(errors) => (
            <>
              <Select name="studentId" label="Student" placeholder="Choose a student" options={students} error={errors.studentId} />
              <Select name="headId" label="Applies to" placeholder="All heads" options={heads} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Select name="kind" label="Type" value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: "percent", label: "Percent" }, { value: "amount", label: "Amount per invoice" }]} />
                <TextField name="value" label={kind === "percent" ? "Percent off" : "Rupees off"} inputMode="decimal" error={errors.value} required />
              </div>
              <TextArea name="reason" label="Reason" rows={2} placeholder="Second child, staff child, merit scholarship" error={errors.reason} required />
              <Checkbox name="isScholarship" label="Counts toward the scholarship quota" />
            </>
          )}
        </FormDialog>
      )}
    </Section>
  );
}
