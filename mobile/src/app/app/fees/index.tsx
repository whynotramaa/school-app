import { formatBs } from "@campus/core/bs";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Button, compactRupees, Empty, Group, Page, Pill, Row, Section, Stat, StatGrid } from "~/ui";

const LINKS = [
  ["/app/fees/invoices", "Invoices", "file"],
  ["/app/fees/dues", "Dues", "clock"],
  ["/app/fees/refunds", "Refunds", "arrow-left"],
  ["/app/fees/structure", "Structure and concessions", "layers"],
  ["/app/fees/reports", "Reports", "chart"],
] as const;

export default function Fees() {
  const q = useLoad("fees.overview");
  return (
    <Page q={q} title="Fees">
      {(d) => (
        <>
          {!d.hasStructure ? (
            <Empty module="fees" title="No fee structure yet" body="Add fee heads and set amounts per grade, then generate the first month of invoices." action={<Button label="Set up fees" onPress={() => go("/app/fees/structure")} />} />
          ) : (
            <Section title={formatBs(d.month, "month")} description="Billed and collected this Bikram Sambat month.">
              <StatGrid>
                <Stat label="Billed" {...compactRupees(d.billed)} />
                <Stat label="Collected" {...compactRupees(d.collected)} />
                <Stat label="Outstanding, all months" {...compactRupees(d.owing)} onPress={() => go("/app/fees/dues")} />
              </StatGrid>
            </Section>
          )}
          <Section title="Manage">
            <Group>
              {LINKS.map(([href, label, icon], i) => <Row key={href} title={label} icon={icon} onPress={() => go(href)} last={i === LINKS.length - 1} />)}
            </Group>
          </Section>
          {d.hasStructure && (
            <Section title="Recent payments">
              <Group>
                {d.recent.length === 0 ? (
                  <Row title="No payments yet" subtitle="Open an invoice and record a payment to issue the first receipt." icon="info" last />
                ) : (
                  d.recent.map((p, i) => (
                    <Row key={p.id} title={p.student} subtitle={`Receipt ${p.receiptNo} · ${formatBs(p.receivedOn, "short")} · ${p.method}`} paisa={p.amount} trailing={p.voided ? <Pill status="rejected" label="Void" /> : undefined} onPress={() => go(`/app/fees/receipts/${p.id}`)} last={i === d.recent.length - 1} />
                  ))
                )}
              </Group>
            </Section>
          )}
        </>
      )}
    </Page>
  );
}
