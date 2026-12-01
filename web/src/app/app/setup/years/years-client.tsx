"use client";

import { useState } from "react";
import { Banner, Button, EmptyState, StatusPill, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { makeYearCurrent, removeTerm, saveTerm, saveYear } from "../actions";

type Year = { id: string; bsYear: number; startsOn: string; endsOn: string; isCurrent: boolean };
type Term = { id: string; yearId: string; name: string; startsOn: string; endsOn: string; position: number };

export function YearsClient({ years, terms, missingCurrent }: { years: Year[]; terms: Term[]; missingCurrent: boolean }) {
  const [yearDialog, setYearDialog] = useState(false);
  const [termDialog, setTermDialog] = useState<{ yearId: string; term?: Term } | null>(null);
  const current = useAction(makeYearCurrent, { success: "Current year changed" });
  const nextYear = (years.at(-1)?.bsYear ?? 2082) + 1;

  return (
    <div className="flex flex-col gap-6">
      {missingCurrent && <Banner tone="warning" title="Choose a current year">Pick which academic year is running now. Attendance, fees and exams use it.</Banner>}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="title2">Academic years</h2>
          <p className="body2 text-ink-2">Each year runs from 1 Baisakh to the end of Chaitra.</p>
        </div>
        <Button icon="plus" variant="secondary" onClick={() => setYearDialog(true)}>Add year</Button>
      </div>

      {years.length === 0 && <div className="cp-card"><EmptyState module="timetable" title="No academic years yet" body="Add the year your school is running now." action={<Button icon="plus" onClick={() => setYearDialog(true)}>Add year</Button>} /></div>}

      {[...years].reverse().map((year) => {
        const yearTerms = terms.filter((t) => t.yearId === year.id);
        return (
          <section key={year.id} className={`cp-card p-0 ${year.isCurrent ? "!border-brand" : ""}`}>
            <div className="flex flex-wrap items-center gap-3 p-5">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="title1 cp-num">BS {year.bsYear}</h3>
                  {year.isCurrent && <StatusPill status="live">Current</StatusPill>}
                </div>
                <p className="body3 mt-0.5 text-ink-2">{formatBs(year.startsOn)} to {formatBs(year.endsOn)}</p>
              </div>
              {!year.isCurrent && <Button size="sm" variant="secondary" loading={current.pending} onClick={() => current.run({ id: year.id })}>Make current</Button>}
              <Button size="sm" variant="ghost" icon="plus" onClick={() => setTermDialog({ yearId: year.id })}>Add term</Button>
            </div>
            {yearTerms.length > 0 && (
              <ul className="border-t border-line">
                {yearTerms.map((term) => (
                  <li key={term.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0">
                    <span className="cp-badge cp-num">{term.position}</span>
                    <span className="label1 flex-1">{term.name}</span>
                    <span className="body3 text-ink-2">{formatBs(term.startsOn, "short")} to {formatBs(term.endsOn, "short")}</span>
                    <RowMenu label={term.name} onEdit={() => setTermDialog({ yearId: year.id, term })} remove={{ action: removeTerm, id: term.id, what: "Term" }} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <FormDialog open={yearDialog} onOpenChange={setYearDialog} title="Add academic year" submitLabel="Add year" success="Year added" action={saveYear}>
        {(errors) => <TextField name="bsYear" label="BS year" inputMode="numeric" defaultValue={nextYear} error={errors.bsYear} required />}
      </FormDialog>

      <FormDialog
        open={!!termDialog}
        onOpenChange={(open) => !open && setTermDialog(null)}
        title={termDialog?.term ? "Edit term" : "Add term"}
        submitLabel="Save term"
        success="Term saved"
        action={saveTerm}
      >
        {(errors) =>
          termDialog && (
            <>
              <input type="hidden" name="id" value={termDialog.term?.id ?? ""} />
              <input type="hidden" name="yearId" value={termDialog.yearId} />
              <div className="grid grid-cols-[1fr_96px] gap-4">
                <TextField name="name" label="Name" placeholder="First terminal" defaultValue={termDialog.term?.name} error={errors.name} required />
                <TextField name="position" label="Order" inputMode="numeric" defaultValue={termDialog.term?.position ?? terms.filter((t) => t.yearId === termDialog.yearId).length + 1} error={errors.position} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <BsDateField name="startsOn" label="Starts" defaultValue={termDialog.term?.startsOn} error={errors.startsOn} required />
                <BsDateField name="endsOn" label="Ends" defaultValue={termDialog.term?.endsOn} error={errors.endsOn} required />
              </div>
            </>
          )
        }
      </FormDialog>
    </div>
  );
}
