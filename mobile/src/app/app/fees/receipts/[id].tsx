import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { formatBs } from "@campus/core/bs";
import { amountInWords, METHOD_LABEL, MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { printHtml, receiptHtml } from "~/features/print/documents";
import { go } from "~/lib/navigation";
import { useLoad } from "~/lib/query";
import { Banner, Button, Card, Divider, Fact, Facts, Page, Text } from "~/ui";

export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("fees.receipt", { id });
  return (
    <Page q={q} title="Receipt">
      {(r) => {
        const { school, payment, invoice, student, lines, balance, receivedBy } = r;
        return (
        <>
          {payment.voided && <Banner tone="error" title="Void">{payment.voidReason ?? ""}</Banner>}
          <Card>
            <View style={{ gap: 4 }}>
              <Text v="label2" color="textTertiary">FEE RECEIPT · {school.name}</Text>
              <Text v="headline2" num>No. {payment.receiptNo}</Text>
              <Text v="body3" color="textSecondary">{formatBs(payment.receivedOn)}</Text>
            </View>
            <Divider />
            <Facts>
              <Fact label="Received from" value={student.name} />
              <Fact label="Admission no." value={student.admissionNo} />
              <Fact label="Class" value={student.className ?? "Not placed"} />
              <Fact label="Invoice" value={`${invoice.number}, ${MONTH_OPTIONS[invoice.bsMonth - 1].label} ${invoice.bsYear}`} />
              <Fact label="Method" value={`${METHOD_LABEL[payment.method]}${payment.reference ? `, ${payment.reference}` : ""}`} />
            </Facts>
            <Divider />
            {lines.map((l) => (
              <View key={l.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                <Text v="body2" style={{ flex: 1 }}>{l.label}{l.discount ? ` (discount ${formatPaisa(l.discount)})` : ""}</Text>
                <Text v="body2" num>{formatPaisa(l.amount - l.discount)}</Text>
              </View>
            ))}
            <Divider />
            <Facts>
              <Fact label="Invoice total" value={formatPaisa(invoice.total)} />
              <Fact label="Amount received" value={formatPaisa(payment.amount)} />
              <Fact label="Balance after this receipt" value={formatPaisa(balance)} />
            </Facts>
            <Text v="body3" color="textSecondary">{amountInWords(payment.amount)}</Text>
            <Text v="body3" color="textTertiary">Received by {receivedBy ?? "the accounts office"}</Text>
          </Card>
          <Button label="Print or save PDF" icon="printer" variant="secondary" onPress={() => printHtml(receiptHtml(r))} block />
          <Button label="Open invoice" variant="ghost" onPress={() => go(`/app/fees/invoices/${invoice.id}`)} block />
        </>
        );
      }}
    </Page>
  );
}
