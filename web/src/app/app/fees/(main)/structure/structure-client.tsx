"use client";

import { useState } from "react";
import { Button, Chip, EmptyState, Select, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { Section } from "@/components/kit/page";
import { useAction } from "@/components/kit/use-action";
import { MONTH_OPTIONS } from "@campus/core/fees";
import { removeHead, saveHead, saveStructure } from "../../actions";

type Head = { id: string; name: string; cadence: "one_time" | "monthly" | "term" | "annual" };
type Grade = { id: string; name: string; plusTwo: boolean };
type Cell = { gradeId: string; streamId: string | null; headId: string; amount: number; months: number[] };

const CADENCE = [
  { value: "monthly", label: "Every month" },
  { value: "term", label: "Each term" },
  { value: "annual", label: "Once a year" },
  { value: "one_time", label: "One time" },
];
const CADENCE_LABEL = Object.fromEntries(CADENCE.map((c) => [c.value, c.label]));

const keyOf = (gradeId: string, streamId: string | null, headId: string) => `${gradeId}:${streamId ?? ""}:${headId}`;

export function StructureClient({ heads, grades, streams, cells }: { heads: Head[]; grades: Grade[]; streams: { id: string; name: string }[]; cells: Cell[] }) {
  const [editing, setEditing] = useState<Head | "new" | null>(null);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(cells.map((c) => [keyOf(c.gradeId, c.streamId, c.headId), String(c.amount / 100)])));
  const [months, setMonths] = useState<Record<string, number[]>>(() => {
    const out: Record<string, number[]> = {};
    for (const c of cells) if (c.months.length) out[c.headId] = c.months;
    return out;
  });

  const rows = grades.flatMap((g) => [
    { gradeId: g.id, streamId: null as string | null, label: g.name },
    ...(g.plusTwo ? streams.map((s) => ({ gradeId: g.id, streamId: s.id as string | null, label: `${g.name}, ${s.name}` })) : []),
  ]);

  const save = useAction(saveStructure, { success: "Fee structure saved" });

  function submit() {
    const out: { gradeId: string; streamId: string | null; headId: string; amount: number }[] = [];
    for (const r of rows) {
      for (const h of heads) {
        const amount = Math.round(Number(values[keyOf(r.gradeId, r.streamId, h.id)] || 0) * 100);
        if (amount > 0) out.push({ gradeId: r.gradeId, streamId: r.streamId, headId: h.id, amount });
      }
    }
    save.run({ cells: out, months });
  }

  function toggle(headId: string, month: number) {
    setMonths((prev) => {
      const current = prev[headId] ?? [];
      return { ...prev, [headId]: current.includes(month) ? current.filter((m) => m !== month) : [...current, month].sort((a, b) => a - b) };
    });
  }

  const periodic = heads.filter((h) => h.cadence !== "monthly");

  return (
    <>
      <Section title="Fee heads" description="What the school charges for. Monthly heads bill every month, the rest bill in the months you choose." actions={<Button icon="plus" onClick={() => setEditing("new")}>Add head</Button>}>
        {heads.length === 0 ? (
          <div className="cp-card">
            <EmptyState module="fees" title="No fee heads yet" body="Start with monthly tuition, then add admission, exam, lab or ECA fees." action={<Button onClick={() => setEditing("new")}>Add head</Button>} />
          </div>
        ) : (
          <div className="cp-card flex flex-col p-0">
            {heads.map((h) => (
              <div key={h.id} className="flex items-center gap-4 border-b border-line px-6 py-4 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="label1">{h.name}</p>
                  <p className="body3 mt-1 text-ink-3">{CADENCE_LABEL[h.cadence]}</p>
                </div>
                <RowMenu label={h.name} onEdit={() => setEditing(h)} remove={{ action: removeHead, id: h.id, what: "Head" }} />
              </div>
            ))}
          </div>
        )}
      </Section>

      {heads.length > 0 && (
        <Section title="Amounts by grade" description="Rupees per billing period for the current year. Stream rows override the grade row for that stream. Leave blank to skip.">
          <div className="cp-card overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="label2 px-6 py-3 font-medium text-ink-3">Grade</th>
                  {heads.map((h) => <th key={h.id} className="label2 px-3 py-3 font-medium text-ink-3">{h.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.gradeId}${r.streamId}`} className="border-b border-line last:border-b-0">
                    <td className="label1 px-6 py-3 whitespace-nowrap">{r.label}</td>
                    {heads.map((h) => (
                      <td key={h.id} className="px-3 py-3">
                        <TextField
                          aria-label={`${r.label} ${h.name}`}
                          inputMode="decimal"
                          placeholder="0"
                          value={values[keyOf(r.gradeId, r.streamId, h.id)] ?? ""}
                          onChange={(e) => setValues((prev) => ({ ...prev, [keyOf(r.gradeId, r.streamId, h.id)]: e.target.value }))}
                          className="min-w-28"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {periodic.length > 0 && (
            <div className="mt-10 flex flex-col gap-8">
              {periodic.map((h) => (
                <div key={h.id}>
                  <p className="label1 mb-3">{h.name} is billed in</p>
                  <div className="cp-chips">
                    {MONTH_OPTIONS.map((m) => (
                      <Chip key={m.value} selected={(months[h.id] ?? []).includes(Number(m.value))} onClick={() => toggle(h.id, Number(m.value))}>{m.label}</Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10">
            <Button loading={save.pending} onClick={submit}>Save amounts</Button>
          </div>
        </Section>
      )}

      {editing && (
        <FormDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          title={editing === "new" ? "Add fee head" : `Edit ${editing.name}`}
          submitLabel="Save head"
          success="Fee head saved"
          action={saveHead}
        >
          {(errors) => (
            <>
              {editing !== "new" && <input type="hidden" name="id" value={editing.id} />}
              <TextField name="name" label="Name" placeholder="Monthly tuition" defaultValue={editing === "new" ? "" : editing.name} error={errors.name} required autoFocus />
              <Select name="cadence" label="Billed" defaultValue={editing === "new" ? "monthly" : editing.cadence} options={CADENCE} />
            </>
          )}
        </FormDialog>
      )}
    </>
  );
}
