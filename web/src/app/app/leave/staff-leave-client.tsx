"use client";

import { useState } from "react";
import { Banner, Button, Card, DataTable, EmptyState, ProgressBar, Select, StatusPill } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { Section } from "@/components/kit/page";
import { useAction } from "@/components/kit/use-action";
import { formatBs, todayIso } from "@campus/core/bs";
import { cancelLeave, decideStaffLeave, exportStaffLeaves, requestLeave } from "./actions";

type Status = "waiting" | "approved" | "rejected";
type Mine = { id: string; type: string; startsOn: string; endsOn: string; days: number; reason: string; status: Status };
type Waiting = Omit<Mine, "id"> & { id: string; name: string; designation: string | null; own: boolean };
type Balance = { id: string; name: string; annualDays: number; used: number };

const range = (r: { startsOn: string; endsOn: string; days: number }) => `${formatBs(r.startsOn, "short")}${r.endsOn === r.startsOn ? "" : ` to ${formatBs(r.endsOn, "short")}`} · ${r.days} day${r.days === 1 ? "" : "s"}`;

export function StaffLeaveClient({ linked, isLeader, balances, mine, queue }: { linked: boolean; isLeader: boolean; balances: Balance[]; mine: Mine[]; queue: Waiting[] }) {
  const [requesting, setRequesting] = useState(false);
  const decide = useAction(decideStaffLeave, { success: "Decision saved. The teacher is notified" });
  const cancel = useAction(cancelLeave, { success: "Request cancelled" });

  return (
    <div>
      {!linked && <div className="mb-10"><Banner tone="info">Your account isn't linked to a staff profile yet, so you can't request leave. Ask the office to add you.</Banner></div>}

      {isLeader && (
        <Section title="Waiting for approval" description="Approved leave marks the teacher as away on the substitutions page." actions={<ExportButton action={() => exportStaffLeaves(undefined)} filename="staff-leave" />}>
          {queue.length === 0 ? (
            <Card><EmptyState module="attendance" title="Nothing is waiting" body="New leave requests from staff show up here." /></Card>
          ) : (
            <ul className="flex flex-col gap-4">
              {queue.map((q) => (
                <li key={q.id} className="cp-card flex flex-wrap items-center gap-x-6 gap-y-4">
                  <div className="min-w-56 flex-1">
                    <div className="label1">{q.name}{q.designation && <span className="body3 ml-2 text-ink-3">{q.designation}</span>}</div>
                    <div className="body2 mt-1 text-ink-2">{q.type} · {range(q)}</div>
                    <div className="body3 mt-1 text-ink-3">{q.reason}</div>
                  </div>
                  {q.own ? (
                    <span className="body3 text-ink-3">Someone else has to decide your leave</span>
                  ) : (
                    <div className="flex gap-3">
                      <Button variant="secondary" loading={decide.pending} onClick={() => decide.run({ id: q.id, status: "rejected" })}>Decline</Button>
                      <Button loading={decide.pending} onClick={() => decide.run({ id: q.id, status: "approved" })}>Approve</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section title="Your balance" description="Approved days this academic year.">
        {balances.length === 0 ? (
          <Card><EmptyState module="attendance" title="No leave types yet" body="The principal adds leave types such as casual or sick leave in setup." /></Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {balances.map((b) => (
              <Card key={b.id}>
                <div className="label1">{b.name}</div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="moment2 cp-num">{Math.max(b.annualDays - b.used, 0)}</span>
                  <span className="body2 text-ink-2">of {b.annualDays} days left</span>
                </div>
                <div className="mt-5"><ProgressBar value={b.annualDays ? Math.min((b.used / b.annualDays) * 100, 100) : 0} /></div>
              </Card>
            ))}
          </div>
        )}
      </Section>

      {linked && (
        <Section title="Your requests" actions={<Button icon="plus" onClick={() => setRequesting(true)} disabled={balances.length === 0}>Request leave</Button>}>
          <DataTable
            rows={mine}
            pageSize={25}
            empty="You haven't requested any leave."
            columns={[
              { key: "type", label: "Type", sortable: true },
              { key: "startsOn", label: "Dates", sortable: true, render: (r: Mine) => range(r) },
              { key: "reason", label: "Reason" },
              { key: "status", label: "Status", render: (r: Mine) => <StatusPill status={r.status} /> },
              { key: "id", label: "", align: "right", render: (r: Mine) => r.status === "waiting" && <Button size="sm" variant="ghost" onClick={() => cancel.run({ id: r.id })}>Cancel</Button> },
            ]}
          />
        </Section>
      )}

      {requesting && (
        <FormDialog open onOpenChange={setRequesting} title="Request leave" submitLabel="Send request" success="Request sent" action={requestLeave}>
          {(errors) => (
            <>
              <Select name="typeId" label="Leave type" options={balances.map((b) => ({ value: b.id, label: b.name }))} defaultValue={balances[0]?.id} error={errors.typeId} />
              <div className="grid gap-5 sm:grid-cols-2">
                <BsDateField name="startsOn" label="From" defaultValue={todayIso()} required error={errors.startsOn} />
                <BsDateField name="endsOn" label="To" defaultValue={todayIso()} required error={errors.endsOn} />
              </div>
              <TextArea name="reason" label="Reason" placeholder="Family function in Pokhara" error={errors.reason} required />
              <p className="body3 text-ink-2">Holidays and Saturdays aren't counted.</p>
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
