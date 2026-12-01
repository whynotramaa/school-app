import { View } from "react-native";
import { formatPaisa } from "@campus/core/money";
import type { Status } from "@campus/core/ui";
import { Card, Columns, Empty, Group, Pill, Row, Text, useColors } from "~/ui";

type Result = { exam: { id: string; name: string; sectionId: string }; overall: { gpa: number | null; letter: string | null; ng: boolean }; rank: number | null; subjects?: { name: string; letter?: string | null; gpa?: number | null }[] };

export function ResultsBlock({ results, onExam }: { results: Result[]; onExam?: (r: Result) => void }) {
  const c = useColors();
  if (!results.length) return <Empty module="exams" title="No published results yet" body="They appear here after an exam is published." />;
  return (
    <>
      <Card style={{ gap: 16 }}>
        <Text v="label2" color="textSecondary">GPA across exams</Text>
        <Columns data={results.map(({ exam, overall }) => ({ label: exam.name, value: overall.gpa ?? 0 }))} format={(n) => n.toFixed(2)} axis={(n) => n.toFixed(1)} max={4} tone={(_, i) => (results[i].overall.ng ? c.error : undefined)} />
      </Card>
      <Group>
        {[...results].reverse().map((r, i) => (
          <Row key={r.exam.id} title={r.exam.name} subtitle={`GPA ${r.overall.gpa?.toFixed(2) ?? "-"} · ${r.overall.letter ?? ""}${r.overall.ng ? " · Not graded" : ""}`} value={r.rank ? `Rank ${r.rank}` : "Not ranked"} onPress={onExam && (() => onExam(r))} last={i === results.length - 1} />
        ))}
      </Group>
    </>
  );
}

type Invoice = { id: string; number: number; period: string; total: number; paid: number; status: { pill: string; label: string } };

export function FeesBlock({ owing, invoices, onInvoice }: { owing: number; invoices: Invoice[]; onInvoice?: (id: string) => void }) {
  return (
    <>
      <Card>
        <Text v="label2" color="textSecondary">Outstanding</Text>
        <Text v="headline3" num>{formatPaisa(owing)}</Text>
      </Card>
      {invoices.length === 0 ? (
        <Empty module="fees" title="No invoices yet" body="They appear here once the month is billed." />
      ) : (
        <Group>
          {invoices.map((inv, i) => (
            <Row key={inv.id} title={`Invoice ${inv.number}`} subtitle={inv.period} meta={inv.paid ? `${formatPaisa(inv.paid)} paid` : null} paisa={inv.total} trailing={<Pill status={inv.status.pill as Status} label={inv.status.label} />} onPress={onInvoice && (() => onInvoice(inv.id))} last={i === invoices.length - 1} />
          ))}
        </Group>
      )}
    </>
  );
}
