"use client";

import { useState } from "react";
import { Button, Chip, EmptyState, Select, Tag, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { adToBs, BS_MONTHS, daysBetween, formatBs } from "@campus/core/bs";
import { removeCalendarEntry, saveCalendarEntry } from "../actions";

type Kind = "holiday" | "event" | "exam";
type Entry = { id: string; kind: Kind; title: string; startsOn: string; endsOn: string; notes: string | null };

const KIND: Record<Kind, { label: string; module: "attendance" | "notices" | "academics" }> = {
  holiday: { label: "Holiday", module: "attendance" },
  event: { label: "Event", module: "notices" },
  exam: { label: "Exam", module: "academics" },
};

export function CalendarClient({ entries, canEdit }: { entries: Entry[]; canEdit: boolean }) {
  const [filter, setFilter] = useState<Kind | null>(null);
  const [editing, setEditing] = useState<Entry | "new" | null>(null);
  const shown = entries.filter((e) => !filter || e.kind === filter);
  const byMonth = Map.groupBy(shown, (e) => {
    const bs = adToBs(e.startsOn);
    return `${BS_MONTHS[bs.month - 1]} ${bs.year}`;
  });
  const entry = editing === "new" ? null : editing;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="cp-chips flex-1">
          <Chip selected={!filter} onClick={() => setFilter(null)} count={entries.length}>All</Chip>
          {(Object.keys(KIND) as Kind[]).map((k) => (
            <Chip key={k} selected={filter === k} onClick={() => setFilter(filter === k ? null : k)} count={entries.filter((e) => e.kind === k).length}>{KIND[k].label}s</Chip>
          ))}
        </div>
        {canEdit && <Button icon="plus" onClick={() => setEditing("new")}>Add to calendar</Button>}
      </div>

      {shown.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="events" title="Nothing on the calendar" body={canEdit ? "Add Dashain and Tihar holidays, exam weeks and school events so attendance and fees skip the right days." : "Holidays, exam weeks and school events show up here once the school adds them."} action={canEdit ? <Button icon="plus" onClick={() => setEditing("new")}>Add to calendar</Button> : undefined} />
        </div>
      ) : (
        [...byMonth].map(([month, items]) => (
          <section key={month}>
            <h3 className="label2 mb-2 tracking-[0.06em] text-ink-3 uppercase">{month}</h3>
            <ul className="cp-card divide-y divide-line p-0">
              {items.map((e) => {
                const days = daysBetween(e.startsOn, e.endsOn) + 1;
                return (
                  <li key={e.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="w-14 shrink-0 text-center">
                      <div className="title1 cp-num leading-none">{adToBs(e.startsOn).day}</div>
                      <div className="label3 mt-1 text-ink-3">{formatBs(e.startsOn, "short").split(" ")[1]}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="label1 truncate">{e.title}</div>
                      <div className="body3 text-ink-2">{days > 1 ? `${days} days, until ${formatBs(e.endsOn, "short")}` : "One day"}{e.notes ? ` · ${e.notes}` : ""}</div>
                    </div>
                    <Tag module={KIND[e.kind].module}>{KIND[e.kind].label}</Tag>
                    {canEdit && <RowMenu label={e.title} onEdit={() => setEditing(e)} remove={{ action: removeCalendarEntry, id: e.id, what: "Entry" }} />}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      <FormDialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)} title={entry ? "Edit calendar entry" : "Add to calendar"} submitLabel="Save" success="Calendar updated" action={saveCalendarEntry}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={entry?.id ?? ""} />
            <TextField name="title" label="Title" placeholder="Dashain holidays" defaultValue={entry?.title} error={errors.title} required />
            <Select name="kind" label="Type" defaultValue={entry?.kind ?? "holiday"} options={(Object.keys(KIND) as Kind[]).map((k) => ({ value: k, label: KIND[k].label }))} />
            <div className="grid gap-4 sm:grid-cols-2">
              <BsDateField name="startsOn" label="From" defaultValue={entry?.startsOn} error={errors.startsOn} required />
              <BsDateField name="endsOn" label="To" defaultValue={entry?.endsOn} error={errors.endsOn} required />
            </div>
            <TextArea name="notes" label="Notes" rows={2} defaultValue={entry?.notes ?? ""} />
          </>
        )}
      </FormDialog>
    </div>
  );
}
