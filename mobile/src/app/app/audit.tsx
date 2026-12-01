import { useState } from "react";
import { ScrollView, View } from "react-native";
import { formatBsDateTime } from "@campus/core/time";
import { AUDIT_CATEGORIES, actionLabel, actionTone, entityCategory, entityLabel, type AuditCategory } from "@campus/core/audit";
import { ExportButton } from "~/lib/export";
import { useParams } from "~/lib/params";
import { useLoad } from "~/lib/query";
import { Button, Card, Chips, DateField, Empty, Fact, Facts, ListPage, Pill, Row, Select, Sheet, Text, TextField } from "~/ui";

type Data = NonNullable<ReturnType<typeof useLoad<"audit.list">>["data"]>;
type Entry = Data["rows"][number];
type Key = "category" | "entity" | "actor" | "action" | "from" | "to" | "q" | "sort" | "dir";

const field = (key: string) => {
  const t = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const SORTS = [
  { value: "at:desc", label: "Newest first" },
  { value: "at:asc", label: "Oldest first" },
  { value: "actor:asc", label: "Who, A to Z" },
  { value: "action:asc", label: "Action, A to Z" },
  { value: "entity:asc", label: "Record, A to Z" },
];

export default function Audit() {
  const [p, set] = useParams("category", "entity", "actor", "action", "from", "to", "q", "sort", "dir", "page");
  const q = useLoad("audit.list", p);
  const [open, setOpen] = useState<Entry | null>(null);
  const [filters, setFilters] = useState(false);
  const [needle, setNeedle] = useState(p.q ?? "");
  const d = q.data;
  const filter = (next: Partial<Record<Key, string>>) => set({ ...next, page: "1" });
  const t = open ? formatBsDateTime(open.at) : null;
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
          const { sort, dir, ...rest } = x.filters;
          const active = Object.values(rest).some(Boolean);
          const present = new Set(x.options.counts.map((c) => entityCategory(c.entity) ?? "other"));
          const cats = (Object.keys(AUDIT_CATEGORIES) as AuditCategory[]).filter((c) => present.has(c));
          return (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Chips value={x.filters.category} options={[{ value: "", label: "Everything" }, ...cats.map((c) => ({ value: c, label: AUDIT_CATEGORIES[c].label })), ...(present.has("other") ? [{ value: "other", label: "Other" }] : [])]} onChange={(v) => filter({ category: v, entity: "" })} />
              </ScrollView>
              <TextField label="Search" icon="search" placeholder="Person, student, receipt or id" value={needle} onChangeText={setNeedle} returnKeyType="search" onSubmitEditing={() => filter({ q: needle.trim() })} autoCapitalize="none" autoCorrect={false} />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Button label={filters ? "Hide filters" : "Filters"} variant="secondary" icon="sliders" onPress={() => setFilters(!filters)} grow />
                {active && <Button label="Clear" variant="ghost" onPress={() => { setNeedle(""); set({ category: "", entity: "", actor: "", action: "", from: "", to: "", q: "", page: "1" }); }} />}
              </View>
              {filters && (
                <Card>
                  <Select label="Sort" value={`${sort}:${dir}`} options={SORTS} onChange={(v) => { const [s, o] = v.split(":"); filter({ sort: s, dir: o }); }} />
                  <Select label="Who" value={x.filters.actor} options={[{ value: "", label: "Anyone" }, ...x.options.actors]} onChange={(v) => filter({ actor: v })} searchable />
                  <Select label="Did" value={x.filters.action} options={[{ value: "", label: "Any action" }, ...x.options.actions.map((a) => ({ value: a, label: actionLabel(a) }))]} onChange={(v) => filter({ action: v })} searchable />
                  <Select label="What" value={x.filters.entity} options={[{ value: "", label: "Any record" }, ...x.options.entities.filter((e) => !x.filters.category || (entityCategory(e) ?? "other") === x.filters.category).map((e) => ({ value: e, label: entityLabel(e) }))]} onChange={(v) => filter({ entity: v })} searchable />
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <View style={{ flex: 1 }}><DateField label="From" value={x.filters.from} onChange={(v) => filter({ from: v })} /></View>
                    <View style={{ flex: 1 }}><DateField label="To" value={x.filters.to} onChange={(v) => filter({ to: v })} /></View>
                  </View>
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
        empty={<Empty module="academics" title="No entries" body={d && p.q ? "Nothing matches these filters. Widen the dates or clear a filter." : "Every change, approval, scan and booking made in Campus shows up here."} />}
        render={(r, last) => {
          const w = formatBsDateTime(r.at);
          return (
            <Row
              title={`${actionLabel(r.action)} · ${entityLabel(r.entity)}`}
              subtitle={r.target ?? undefined}
              meta={`${r.actor ?? "System"}${r.actorRole ? ` (${r.actorRole})` : ""} · ${w.date} ${w.time}`}
              trailing={<Pill tone={actionTone(r.action) ?? "neutral"} label={AUDIT_CATEGORIES[entityCategory(r.entity) as AuditCategory]?.label ?? "Other"} />}
              onPress={() => setOpen(r)}
              last={last}
            />
          );
        }}
      />
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `${actionLabel(open.action)} · ${entityLabel(open.entity)}` : ""} description={open ? `${open.actor ?? "System"}${open.actorRole ? ` (${open.actorRole})` : ""}` : undefined}>
        {open && t && (
          <View style={{ gap: 24 }}>
            <Facts>
              <Fact label="When" value={`${t.date} at ${t.time}`} />
              <Fact label="Record" value={open.target ?? entityLabel(open.entity)} />
              <Fact label="Record id" value={open.entityId || "None"} />
            </Facts>
            <Text v="title3">{open.created ? "Details submitted" : "What changed"}</Text>
            {open.changes.length ? (
              <Facts>
                {open.changes.map((c) => <Fact key={c.key} label={field(c.key)} value={open.created ? c.to || "Empty" : `${c.from || "Empty"} → ${c.to || "Empty"}`} />)}
              </Facts>
            ) : <Text v="body2" color="textSecondary">No field changes recorded.</Text>}
          </View>
        )}
      </Sheet>
    </>
  );
}
