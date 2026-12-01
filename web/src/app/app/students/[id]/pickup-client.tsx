"use client";

import { useState } from "react";
import { Avatar, Button, TextField } from "@/campus";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { addPickupPerson, removePickupPerson } from "./pickup-actions";

type Person = { id: string; name: string; relation: string; phone: string | null; photoUrl: string | null };

export function PickupClient({ studentId, people }: { studentId: string; people: Person[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="title2">Authorised pickup</h2>
        <Button variant="secondary" icon="plus" onClick={() => setOpen(true)}>Add person</Button>
      </div>
      {people.length === 0 ? (
        <div className="cp-card body2 p-6 text-center text-ink-2">No pickup persons yet. Add the people allowed to collect this student.</div>
      ) : (
        <div className="cp-card flex flex-col p-0">
          {people.map((p) => (
            <div key={p.id} className="flex items-center gap-4 border-b border-line px-6 py-4 last:border-b-0">
              <Avatar name={p.name} src={p.photoUrl ?? undefined} size={48} />
              <div className="min-w-0 flex-1">
                <p className="label1">{p.name}</p>
                <p className="body3 mt-1 text-ink-3">{[p.relation, p.phone].filter(Boolean).join(" · ")}</p>
              </div>
              <RowMenu label={p.name} remove={{ action: removePickupPerson, id: p.id, what: "Pickup person" }} />
            </div>
          ))}
        </div>
      )}
      {open && (
        <FormDialog open onOpenChange={setOpen} title="Add pickup person" submitLabel="Add person" action={addPickupPerson} success="Pickup person added">
          {(errors) => (
            <>
              <input type="hidden" name="studentId" value={studentId} />
              <TextField name="name" label="Name" placeholder="Ramesh Karki" error={errors.name} required />
              <TextField name="relation" label="Relation" placeholder="Uncle" error={errors.relation} required />
              <TextField name="phone" label="Phone" placeholder="98XXXXXXXX" inputMode="tel" error={errors.phone} />
              <div className="flex flex-col gap-2">
                <label htmlFor="pickup-photo" className="label2">Photo</label>
                <input id="pickup-photo" type="file" name="photo" accept="image/png,image/jpeg,image/webp" className="body3 text-ink-2 file:mr-3 file:h-8 file:cursor-pointer file:rounded-full file:border file:border-line-2 file:bg-transparent file:px-3 file:text-xs file:font-medium file:text-ink" />
                <p className="body3 text-ink-3">Shown to the front office to verify who collects the student.</p>
              </div>
            </>
          )}
        </FormDialog>
      )}
    </section>
  );
}
