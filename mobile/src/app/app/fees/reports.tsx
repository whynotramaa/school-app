import { View } from "react-native";
import { formatPaisa } from "@campus/core/money";
import { ExportButton } from "~/lib/export";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Banner, Chips, DateField, Empty, ListPage, Row } from "~/ui";

const OPTIONS = [
  { value: "daybook", label: "Day book" },
  { value: "methods", label: "By method" },
  { value: "heads", label: "By head" },
  { value: "dues", label: "Dues" },
  { value: "scholarship", label: "Scholarships" },
];

export default function FeeReports() {
  const [p, set] = useParams("r", "from", "to");
  const q = useLoad("fees.report", p);
  const d = q.data;
  const ranged = d ? ["daybook", "methods", "heads"].includes(d.kind) : false;
  return (
    <ListPage
      q={q}
      title="Fee reports"
      headerRight={() => (d ? <ExportButton action="fees.exportReport" input={{ kind: d.kind, from: d.from, to: d.to }} filename={d.report.title.toLowerCase().replaceAll(" ", "-")} /> : null)}
      rows={(x) => x.report.rows.map((r, i) => ({ r, i }))}
      keyOf={({ i }) => String(i)}
      header={(x) => (
        <>
          <Chips value={x.kind} options={OPTIONS} onChange={(v) => set({ r: v })} />
          {ranged && (
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}><DateField label="From" value={x.from} onChange={(v) => set({ from: v })} /></View>
              <View style={{ flex: 1 }}><DateField label="To" value={x.to} onChange={(v) => set({ to: v })} /></View>
            </View>
          )}
          {x.report.summary && <Banner tone="info">{x.report.summary}</Banner>}
        </>
      )}
      empty={<Empty module="fees" title="Nothing to show" body={ranged ? "No records in this date range. Try a wider range." : "No records yet."} />}
      render={({ r }, last) => {
        const cols = d!.report.columns;
        const cell = (c: (typeof cols)[number]) => (c.money && typeof r[c.key] === "number" ? formatPaisa(r[c.key] as number) : String(r[c.key] ?? ""));
        const money = cols.filter((c) => c.money);
        const rest = cols.filter((c) => !c.money);
        return <Row title={rest[0] ? cell(rest[0]) : ""} subtitle={rest.slice(1).map((c) => `${c.header} ${cell(c)}`).join(" · ") || null} meta={money.slice(0, -1).map((c) => `${c.header} ${cell(c)}`).join(" · ") || null} value={money.length ? cell(money[money.length - 1]) : null} last={last} />;
      }}
    />
  );
}
