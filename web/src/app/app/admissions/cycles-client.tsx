"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banner, Button, Chip, DataTable, EmptyState, Select, StatusPill, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { INTAKE_LABEL, STAGES, STAGE_LABEL, type Stage } from "@campus/core/admissions";
import { formatBs } from "@campus/core/bs";
import { createCycle } from "./actions";

type Cycle = {
  id: string;
  name: string;
  intake: "main" | "plus_two";
  opensOn: string;
  closesOn: string;
  seats: number | null;
  scholarshipSeats: number;
  stages: Partial<Record<Stage, number>>;
  state: "open" | "upcoming" | "closed";
};

const STATE_LABEL = { open: "Open", upcoming: "Upcoming", closed: "Closed" } as const;
const STATE_PILL = { open: "live", upcoming: "pending", closed: "waiting" } as const;

export function CyclesClient({ cycles, slug }: { cycles: Cycle[]; slug: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | Cycle["state"]>("all");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "n" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, select")) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setCreating(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rows = cycles.filter((c) => filter === "all" || c.state === filter);
  const dialog = creating && <CreateDialog onOpenChange={setCreating} onDone={(id) => router.push(`/app/admissions/${id}`)} />;

  if (cycles.length === 0) {
    return (
      <div className="cp-card">
        <EmptyState
          module="academics"
          title="No admission cycles yet"
          body="Open a cycle for the main intake or the +2 intake. Parents apply online and applications land in the pipeline."
          action={<Button icon="plus" onClick={() => setCreating(true)}>New cycle</Button>}
        />
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Banner tone="info" action={<Link href={`/apply/${slug}`} target="_blank" className="cp-btn cp-btn--secondary cp-btn--sm">Open form</Link>}>
        Parents apply at <span className="cp-num">/apply/{slug}</span>. Only open cycles appear on the form.
      </Banner>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="cp-chips">
          {(["all", "open", "upcoming", "closed"] as const).map((s) => (
            <Chip key={s} selected={filter === s} count={s === "all" ? cycles.length : cycles.filter((c) => c.state === s).length} onClick={() => setFilter(s)}>
              {s === "all" ? "All" : STATE_LABEL[s]}
            </Chip>
          ))}
        </div>
        <Button icon="plus" onClick={() => setCreating(true)}>New cycle</Button>
      </div>
      <DataTable
        rows={rows}
        pageSize={25}
        onRowClick={(c: Cycle) => router.push(`/app/admissions/${c.id}`)}
        empty="No cycles in this view."
        columns={[
          {
            key: "name",
            label: "Cycle",
            sortable: true,
            render: (c: Cycle) => (
              <span>
                <span className="label1 block">{c.name}</span>
                <span className="body3 mt-0.5 block text-ink-3">{INTAKE_LABEL[c.intake]}</span>
              </span>
            ),
          },
          { key: "state", label: "Status", render: (c: Cycle) => <StatusPill status={STATE_PILL[c.state]}>{STATE_LABEL[c.state]}</StatusPill> },
          {
            key: "opensOn",
            label: "Window",
            sortable: true,
            render: (c: Cycle) => (
              <span>
                <span className="block">{formatBs(c.opensOn)}</span>
                <span className="body3 text-ink-3">to {formatBs(c.closesOn)}</span>
              </span>
            ),
          },
          {
            key: "stages",
            label: "Pipeline",
            render: (c: Cycle) => {
              const parts = STAGES.filter((s) => s !== "admitted" && c.stages[s]).map((s) => `${c.stages[s]} ${STAGE_LABEL[s].toLowerCase()}`);
              return parts.length ? <span className="body3 text-ink-2">{parts.join(" · ")}</span> : <span className="text-ink-3">No applications</span>;
            },
          },
          {
            key: "seats",
            label: "Seats filled",
            align: "right",
            render: (c: Cycle) => <span className="cp-num">{c.stages.admitted ?? 0}{c.seats ? ` / ${c.seats}` : ""}</span>,
          },
        ]}
      />
      {dialog}
    </div>
  );
}

function CreateDialog({ onOpenChange, onDone }: { onOpenChange: (open: boolean) => void; onDone: (id: string) => void }) {
  return (
    <FormDialog open onOpenChange={onOpenChange} title="New admission cycle" submitLabel="Create cycle" success="Cycle created" action={createCycle} onDone={(r) => onDone(r.id)}>
      {(errors) => (
        <>
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
            <Select name="intake" label="Intake" defaultValue="main" options={[{ value: "main", label: "Main intake" }, { value: "plus_two", label: "+2 intake" }]} error={errors.intake} />
            <TextField name="name" label="Name" placeholder="Main intake 2083" error={errors.name} required autoFocus />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
            <BsDateField name="opensOn" label="Opens on" error={errors.opensOn} required />
            <BsDateField name="closesOn" label="Closes on" error={errors.closesOn} required />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
            <TextField name="seats" label="Seats" inputMode="numeric" placeholder="120" error={errors.seats} />
            <TextField name="scholarshipSeats" label="Scholarship seats" inputMode="numeric" placeholder="10" error={errors.scholarshipSeats} />
          </div>
        </>
      )}
    </FormDialog>
  );
}
