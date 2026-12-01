import { useMemo, useState } from "react";
import { View } from "react-native";
import { bsToAd, formatBs } from "@campus/core/bs";
import { displayStatus, MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { ExportButton } from "~/lib/export";
import { go } from "~/lib/navigation";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Banner, DateField, Empty, FormSheet, IconButton, ListPage, Pill, Row, Select, toast, ToggleChip, useForm, useSheet } from "~/ui";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "due", label: "Due" },
  { key: "overdue", label: "Overdue" },
  { key: "partial", label: "Partial" },
  { key: "paid", label: "Paid" },
  { key: "void", label: "Void" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

export default function Invoices() {
  const [p, set] = useParams("month");
  const q = useLoad("fees.invoices", p);
  const [filter, setFilter] = useState<Filter>("all");
  const [gradeId, setGradeId] = useState("");
  const generate = useSheet();
  const d = q.data;
  const rows = useMemo(() => (d ? d.rows.map((r) => ({ ...r, display: displayStatus(r.status, r.dueOn, d.today) })) : []), [d]);
  return (
    <>
      <ListPage
        q={q}
        title="Invoices"
        headerRight={() => (
          <View style={{ flexDirection: "row" }}>
            {d && <ExportButton action="fees.exportInvoices" input={{ month: d.month }} filename="invoices" />}
            <IconButton icon="plus" label="Generate invoices" onPress={() => generate.show()} />
          </View>
        )}
        rows={() => rows.filter((r) => (filter === "all" || r.display.key === filter) && (!gradeId || r.gradeId === gradeId))}
        keyOf={(r) => r.id}
        search={(r) => `${r.student} ${r.admissionNo} ${r.number}`}
        searchPlaceholder="Student, admission no. or invoice no."
        header={(x) => (
          <>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}><Select label="Month" value={String(x.month || "all")} options={[{ value: "all", label: "All months" }, ...MONTH_OPTIONS]} onChange={(v) => set({ month: v })} /></View>
              <View style={{ flex: 1 }}><Select label="Grade" value={gradeId} options={[{ value: "", label: "All grades" }, ...x.grades]} onChange={setGradeId} /></View>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {FILTERS.map((f) => <ToggleChip key={f.key} label={f.label} count={f.key === "all" ? rows.length : rows.filter((r) => r.display.key === f.key).length} on={filter === f.key} onPress={() => setFilter(f.key)} />)}
            </View>
          </>
        )}
        empty={<Empty module="fees" title={d?.month ? `No invoices for ${MONTH_OPTIONS[d.month - 1].label}` : "No invoices"} body="Generate invoices to bill every active student from the fee structure, transport and concessions." />}
        render={(r, last) => (
          <Row
            title={r.student}
            subtitle={`No. ${r.number} · ${MONTH_OPTIONS[r.bsMonth - 1].label} · due ${formatBs(r.dueOn, "short")}`}
            meta={[r.section, r.admissionNo, r.paid ? `${formatPaisa(r.paid)} paid` : null].filter(Boolean).join(" · ")}
            paisa={r.total}
            trailing={<Pill status={r.display.pill} label={r.display.label} />}
            onPress={() => go(`/app/fees/invoices/${r.id}`)}
            last={last}
          />
        )}
      />
      {d && <Generate open={generate.open} onClose={generate.close} bsYear={d.bsYear} month={d.month || d.currentMonth} onDone={(m) => set({ month: m })} />}
    </>
  );
}

function Generate({ open, onClose, bsYear, month, onDone }: { open: boolean; onClose: () => void; bsYear: number; month: number; onDone: (m: string) => void }) {
  const f = useForm({ bsMonth: String(month), dueOn: bsToAd({ year: bsYear, month, day: 15 }) });
  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title="Generate invoices"
      description="Bills every active student for the month. Students who already have an invoice for it are skipped."
      submitLabel="Generate"
      action="fees.generateMonth"
      input={() => ({ bsMonth: Number(f.values.bsMonth), dueOn: f.values.dueOn })}
      onDone={(r) => {
        toast.success(r.created ? `${r.created} invoices created${r.skipped ? `, ${r.skipped} skipped` : ""}` : "Nothing new to bill. Every student already has an invoice or no fees apply.");
        onDone(f.values.bsMonth);
      }}
    >
      {(errors) => (
        <>
          <Banner tone="info">{`Concessions and transport fees are applied automatically. Invoices are for BS year ${bsYear}.`}</Banner>
          <Select label="BS month" value={f.values.bsMonth} options={MONTH_OPTIONS} onChange={(v) => f.setValues({ bsMonth: v, dueOn: bsToAd({ year: bsYear, month: Number(v), day: 15 }) })} error={errors.bsMonth} />
          <DateField label="Due date" value={f.values.dueOn} onChange={(v) => f.set("dueOn", v)} error={errors.dueOn} required />
        </>
      )}
    </FormSheet>
  );
}
