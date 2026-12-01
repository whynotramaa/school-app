import { useState } from "react";
import { View } from "react-native";
import { formatBsDateTime } from "@campus/core/time";
import { ExportButton } from "~/lib/export";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Button, Card, DateField, Empty, Fact, Facts, ListPage, Row, Select, Sheet, Text, TextField } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"audit.list">>["data"]>;
type Entry = Data["rows"][number];
const named = (list: string[]) => [{ value: "", label: "All" }, ...list.map((v) => ({ value: v, label: v }))];

export default function Audit() {
  const [p, set] = useParams("entity", "actor", "action", "from", "to", "q", "page");
  const q = useLoad("audit.list", p);
  const [open, setOpen] = useState<Entry | null>(null);
  const [filters, setFilters] = useState(false);
  const [needle, setNeedle] = useState(p.q ?? "");
  const d = q.data;
  const filter = (next: Partial<Record<"entity" | "actor" | "action" | "from" | "to" | "q", string>>) => set({ ...next, page: "1" });
  return (
    <>
      <ListPage
        q={q}
        title="Audit log"
        headerRight={() => (d ? <ExportButton action="audit.exportAudit" input={d.filters} filename="audit-log" /> : null)}
        rows={(x) => x.rows}
        keyOf={(r) => r.id}
        header={(x) => {
          const pages = Math.max(1, Math.ceil(x.total / x.pageSize));
          const active = Object.values(x.filters).some(Boolean);
          return (
            <>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label={filters ? "Hide filters" : "Filters"} variant="secondary" icon="sliders" onPress={() => setFilters(!filters)} grow />
                {active && <Button label="Clear" variant="ghost" onPress={() => { setNeedle(""); set({ entity: "", actor: "", action: "", from: "", to: "", q: "", page: "1" }); }} />}
              </View>
              {filters && (
                <Card>
                  <Select label="Entity" value={x.filters.entity} options={named(x.options.entities)} onChange={(v) => filter({ entity: v })} />
                  <Select label="Actor" value={x.filters.actor} options={[{ value: "", label: "Anyone" }, ...x.options.actors]} onChange={(v) => filter({ actor: v })} searchable />
                  <Select label="Action" value={x.filters.action} options={named(x.options.actions)} onChange={(v) => filter({ action: v })} />
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <View style={{ flex: 1 }}><DateField label="From" value={x.filters.from} onChange={(v) => filter({ from: v })} /></View>
                    <View style={{ flex: 1 }}><DateField label="To" value={x.filters.to} onChange={(v) => filter({ to: v })} /></View>
                  </View>
                  <TextField label="Entity id" icon="search" placeholder="Paste an id or part of one" value={needle} onChangeText={setNeedle} returnKeyType="search" onSubmitEditing={() => filter({ q: needle.trim() })} autoCapitalize="none" autoCorrect={false} />
                </Card>
              )}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <Text v="body2" color="textSecondary">{x.total.toLocaleString("en-IN")} {x.total === 1 ? "entry" : "entries"}{pages > 1 ? ` · page ${x.page} of ${pages}` : ""}</Text>
                {pages > 1 && (
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button label="Previous" size="sm" variant="secondary" disabled={x.page <= 1} onPress={() => set({ page: String(x.page - 1) })} />
                    <Button label="Next" size="sm" variant="secondary" disabled={x.page >= pages} onPress={() => set({ page: String(x.page + 1) })} />
                  </View>
                )}
              </View>
            </>
          );
        }}
        empty={<Empty module="academics" title="No entries" body={d && Object.values(d.filters).some(Boolean) ? "Nothing matches these filters. Widen the dates or clear a filter." : "Changes to marks, fees, attendance and records are recorded here."} />}
        render={(r, last) => {
          const t = formatBsDateTime(r.at);
          return <Row title={`${r.entity} · ${r.action}`} subtitle={`${r.actor ?? "System"} · ${t.date} ${t.time}`} meta={r.changes.length ? `${r.changes.length} ${r.changes.length === 1 ? "change" : "changes"}` : "No field changes"} onPress={() => setOpen(r)} last={last} />;
        }}
      />
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `${open.entity} · ${open.action}` : ""} description={open ? `${open.actor ?? "System"} · ${open.entityId}` : undefined}>
        {open && (open.changes.length ? (
          <Facts>
            {open.changes.map((c) => <Fact key={c.key} label={c.key} value={`${c.from || "empty"} → ${c.to || "empty"}`} />)}
          </Facts>
        ) : <Text v="body2" color="textSecondary">No field changes recorded.</Text>)}
      </Sheet>
    </>
  );
}
