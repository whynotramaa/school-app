"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DataTable, EmptyState, Select, TextField } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { TextArea } from "@/components/kit/fields";
import { useAction } from "@/components/kit/use-action";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { exportGatePasses, issueGatePass, listPickups } from "../actions";
import { StudentPicker, type PickStudent } from "../student-picker";

type Row = { id: string; student: string; admissionNo: string; reason: string; pickedUpBy: string; issuer: string | null; date: string; time: string };
type Pickup = { id: string; name: string; relation: string; phone: string | null; photoUrl: string | null };

const OTHER = "other";

export function GatePassesClient({ students, rows }: { students: PickStudent[]; rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useNewShortcut(() => setOpen(true));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <ExportButton action={() => exportGatePasses({})} filename="gate-passes" />
        <Button icon="plus" onClick={() => setOpen(true)}>Issue gate pass</Button>
      </div>
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="attendance" title="No gate passes yet" body="Issue a pass when a student leaves early. The guardian gets an email." action={<Button icon="plus" onClick={() => setOpen(true)}>Issue gate pass</Button>} />
        </div>
      ) : (
        <DataTable
          rows={rows}
          pageSize={25}
          columns={[
            { key: "date", label: "Date", render: (r: Row) => <span><span className="label1 block">{r.date}</span><span className="body3 cp-num text-ink-3">{r.time}</span></span> },
            { key: "student", label: "Student", render: (r: Row) => <span><span className="label1 block">{r.student}</span><span className="body3 text-ink-3">{r.admissionNo}</span></span> },
            { key: "reason", label: "Reason" },
            { key: "pickedUpBy", label: "Picked up by" },
            { key: "issuer", label: "Issued by", render: (r: Row) => r.issuer ?? "" },
          ]}
        />
      )}
      {open && <IssueDialog students={students} onClose={() => setOpen(false)} onDone={() => router.refresh()} />}
    </div>
  );
}

function IssueDialog({ students, onClose, onDone }: { students: PickStudent[]; onClose: () => void; onDone: () => void }) {
  const [studentId, setStudentId] = useState("");
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [who, setWho] = useState("");
  const [typed, setTyped] = useState("");
  const load = useAction(listPickups, { onSuccess: setPickups });

  const person = pickups.find((p) => p.id === who);
  const pickedUpBy = who === OTHER || !pickups.length ? typed : (person?.name ?? "");

  function choose(id: string) {
    setStudentId(id);
    setWho("");
    setPickups([]);
    if (id) load.run({ studentId: id });
  }

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Issue gate pass" submitLabel="Issue pass" action={issueGatePass} success="Gate pass issued and guardian notified" onDone={onDone}>
      {(errors) => (
        <>
          <StudentPicker students={students} value={studentId} onChange={choose} error={errors.studentId} />
          <TextArea name="reason" label="Reason" placeholder="Doctor's appointment" error={errors.reason} required />
          {studentId && pickups.length > 0 && (
            <Select
              label="Picked up by"
              placeholder="Choose a person"
              value={who}
              onChange={(e) => setWho(e.target.value)}
              options={[...pickups.map((p) => ({ value: p.id, label: `${p.name} (${p.relation})` })), { value: OTHER, label: "Someone else" }]}
            />
          )}
          {person && (
            <div className="cp-card flex items-center gap-4 p-4">
              {person.photoUrl ? <img src={person.photoUrl} alt={person.name} className="size-20 rounded-xl object-cover" /> : <div className="body3 grid size-20 place-items-center rounded-xl bg-bg-secondary text-ink-3">No photo</div>}
              <div>
                <p className="label1">{person.name}</p>
                <p className="body3 mt-1 text-ink-2">{person.relation}</p>
                {person.phone && <p className="body3 cp-num mt-1 text-ink-2">{person.phone}</p>}
              </div>
            </div>
          )}
          {studentId && !load.pending && (who === OTHER || !pickups.length) && (
            <TextField label="Person's name" placeholder="Ramesh Karki" value={typed} onChange={(e) => setTyped(e.target.value)} hint={!pickups.length ? "No pickup persons are saved for this student." : undefined} />
          )}
          <input type="hidden" name="pickedUpBy" value={pickedUpBy} />
          {errors.pickedUpBy && <p className="body3 text-error-text">{errors.pickedUpBy}</p>}
        </>
      )}
    </FormDialog>
  );
}
