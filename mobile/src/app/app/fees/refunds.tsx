import { useState } from "react";
import { View } from "react-native";
import { formatBs } from "@campus/core/bs";
import { formatPaisa } from "@campus/core/money";
import { RefundSheet } from "~/features/fees/forms";
import { go } from "~/lib/navigation";
import { useAct, useLoad } from "~/lib/query";
import { confirm, Empty, IconButton, ListPage, Pill, Row, ToggleChip, useSheet } from "~/ui";

const LABEL = { waiting: "Waiting", approved: "Approved", rejected: "Rejected" } as const;
type Status = keyof typeof LABEL;

export default function Refunds() {
  const q = useLoad("fees.refunds");
  const [status, setStatus] = useState<Status | "all">("all");
  const request = useSheet();
  const decide = useAct("fees.decideRefund", { success: "Decision saved" });
  return (
    <>
      <ListPage
        q={q}
        title="Refunds"
        headerRight={() => <IconButton icon="plus" label="Request refund" onPress={() => request.show()} />}
        rows={(d) => d.rows.filter((r) => status === "all" || r.status === status)}
        keyOf={(r) => r.id}
        search={(r) => `${r.student} ${r.receiptNo} ${r.reason}`}
        header={(d) => (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <ToggleChip label="All" count={d.rows.length} on={status === "all"} onPress={() => setStatus("all")} />
            {(Object.keys(LABEL) as Status[]).map((s) => <ToggleChip key={s} label={LABEL[s]} count={d.rows.filter((r) => r.status === s).length} on={status === s} onPress={() => setStatus(s)} />)}
          </View>
        )}
        empty={<Empty module="fees" title="No refunds" body="Refunds are requested against a receipt and approved by the principal or owner." />}
        render={(r, last) => (
          <Row
            title={r.student}
            subtitle={`Receipt ${r.receiptNo} · ${r.reason}`}
            meta={`${formatBs(r.createdAt, "short")}${r.requestedBy ? ` · ${r.requestedBy}` : ""}`}
            paisa={r.amount}
            trailing={<Pill status={r.status} label={LABEL[r.status]} />}
            onPress={() => go(`/app/fees/invoices/${r.invoiceId}`)}
            actions={q.data?.canDecide && r.status === "waiting" ? [
              { label: "Approve", onPress: () => confirm("Approve this refund?", `${formatPaisa(r.amount)} on receipt ${r.receiptNo} will be taken off what ${r.student} has paid.`, "Approve", () => decide.run({ id: r.id, approve: true }), false) },
              { label: "Reject", destructive: true, onPress: () => confirm("Reject this refund?", "The request is closed and nothing changes on the invoice.", "Reject", () => decide.run({ id: r.id, approve: false })) },
            ] : undefined}
            last={last}
          />
        )}
      />
      {request.open && <RefundSheet onClose={request.close} />}
    </>
  );
}
