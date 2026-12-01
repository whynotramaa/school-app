import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { displayStatus, METHOD_LABEL, MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { PaymentSheet, ReasonSheet, RefundSheet } from "~/features/fees/forms";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { moneyParts } from "~/ui/money";
import { Banner, Button, Card, Empty, Group, Page, Pill, Row, Section, Stat, StatGrid, Text } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"fees.invoice">>["data"]>;
type Payment = Data["payments"][number];
type Dialog = { kind: "pay" } | { kind: "voidInvoice" } | { kind: "voidPayment"; payment: Payment } | { kind: "refund"; payment: Payment };

const exact = (paisa: number) => {
  const m = moneyParts(paisa);
  return { prefix: m.prefix, value: m.digits };
};

export default function Invoice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("fees.invoice", { id });
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  return (
    <Page q={q} title="Invoice">
      {({ invoice: inv, student, lines, payments, refunds, today }) => {
        const status = displayStatus(inv.status, inv.dueOn, today);
        const balance = inv.total - inv.paid;
        const open = inv.status !== "void";
        return (
          <>
            <View style={{ gap: 8 }}>
              <Pill status={status.pill} label={status.label} style={{ alignSelf: "flex-start" }} />
              <Text v="headline3" accessibilityRole="header">Invoice {inv.number}</Text>
              <Text v="body3" color="textSecondary">{student.admissionNo} · {MONTH_OPTIONS[inv.bsMonth - 1].label} {inv.bsYear} · due {formatBs(inv.dueOn)}</Text>
            </View>
            <Row title={student.name} subtitle="Open student" icon="user" onPress={() => go(`/app/students/${student.id}`)} last />
            {!open && <Banner tone="warning" title="This invoice is void">{inv.voidReason ?? ""}</Banner>}
            <StatGrid>
              <Stat label="Total" {...exact(inv.total)} />
              <Stat label="Paid" {...exact(inv.paid)} />
              <Stat label="Balance" {...exact(open ? balance : 0)} />
            </StatGrid>
            {open && balance > 0 && <Button label="Record payment" icon="wallet" size="lg" onPress={() => setDialog({ kind: "pay" })} block />}
            <Section title="Lines" description={`Issued ${formatBs(inv.issuedOn)}`}>
              <Card>
                {lines.map((l) => (
                  <View key={l.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text v="body2">{l.label}</Text>
                      {l.discount > 0 && <Text v="label3" color="textTertiary">{formatPaisa(l.amount)} less {formatPaisa(l.discount)}</Text>}
                    </View>
                    <Text v="label1" num>{formatPaisa(l.amount - l.discount)}</Text>
                  </View>
                ))}
              </Card>
            </Section>
            <Section title="Payments">
              {payments.length === 0 ? (
                <Empty card module="fees" title="No payments yet" body="Record cash, cheque or bank payments received at the counter. Each one gets a numbered receipt." />
              ) : (
                <Group>
                  {payments.map((p, i) => {
                    const refunded = refunds.filter((r) => r.paymentId === p.id && r.status === "approved").reduce((t, r) => t + r.amount, 0);
                    return (
                      <Row
                        key={p.id}
                        title={`Receipt ${p.receiptNo}`}
                        subtitle={`${formatBs(p.receivedOn)} · ${METHOD_LABEL[p.method]}${p.reference ? ` · ${p.reference}` : ""}${p.receivedBy ? ` · ${p.receivedBy}` : ""}`}
                        meta={p.voided ? `Void: ${p.voidReason}` : refunded ? `${formatPaisa(refunded)} refunded` : null}
                        paisa={p.amount}
                        onPress={() => go(`/app/fees/receipts/${p.id}`)}
                        actions={p.voided ? undefined : [{ label: "Request refund", onPress: () => setDialog({ kind: "refund", payment: p }) }, { label: "Void payment", destructive: true, onPress: () => setDialog({ kind: "voidPayment", payment: p }) }]}
                        last={i === payments.length - 1}
                      />
                    );
                  })}
                </Group>
              )}
            </Section>
            <Row title="Fonepay QR" subtitle="QR payments turn on once the school connects its merchant account." icon="wallet" last />
            {open && inv.paid === 0 && <Button label="Void invoice" variant="ghost" icon="x-circle" onPress={() => setDialog({ kind: "voidInvoice" })} />}
            {dialog?.kind === "pay" && <PaymentSheet invoiceId={inv.id} balance={balance} onClose={close} />}
            {dialog?.kind === "voidInvoice" && <ReasonSheet action="fees.voidInvoice" id={inv.id} title={`Void invoice ${inv.number}`} description="The invoice stays on record and is marked void." submitLabel="Void invoice" success="Invoice voided" onClose={close} />}
            {dialog?.kind === "voidPayment" && <ReasonSheet action="fees.voidPayment" id={dialog.payment.id} title={`Void receipt ${dialog.payment.receiptNo}`} description="The receipt stays on record, marked void, and the invoice balance is recalculated." submitLabel="Void payment" success="Payment voided" onClose={close} />}
            {dialog?.kind === "refund" && <RefundSheet paymentId={dialog.payment.id} receiptNo={dialog.payment.receiptNo} amount={dialog.payment.amount} onClose={close} />}
          </>
        );
      }}
    </Page>
  );
}
