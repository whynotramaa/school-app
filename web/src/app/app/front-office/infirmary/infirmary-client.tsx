"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Banner, Button, Checkbox, DataTable, EmptyState, StatusPill } from "@/campus";
import { ExportButton } from "@/components/kit/export-button";
import { FormDialog } from "@/components/kit/form-dialog";
import { TextArea } from "@/components/kit/fields";
import { useNewShortcut } from "@/components/kit/use-new-shortcut";
import { exportInfirmary, logInfirmaryVisit } from "../actions";
import { StudentPicker, type PickStudent } from "../student-picker";

type Row = { id: string; student: string; admissionNo: string; complaint: string; action: string; sentHome: boolean; date: string };
type Health = { bloodGroup: string | null; allergies: string | null; medicalNotes: string | null };

export function InfirmaryClient({ students, health, rows }: { students: PickStudent[]; health: Record<string, Health>; rows: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  useNewShortcut(() => setOpen(true));
  const info = health[studentId];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <ExportButton action={() => exportInfirmary({})} filename="infirmary-visits" />
        <Button icon="plus" onClick={() => setOpen(true)}>Log visit</Button>
      </div>
      {rows.length === 0 ? (
        <div className="cp-card">
          <EmptyState module="attendance" title="No infirmary visits yet" body="Log a visit and the guardian gets an email. Press n to start." action={<Button icon="plus" onClick={() => setOpen(true)}>Log visit</Button>} />
        </div>
      ) : (
        <DataTable
          rows={rows}
          pageSize={25}
          columns={[
            { key: "date", label: "Date" },
            { key: "student", label: "Student", render: (r: Row) => <span><span className="label1 block">{r.student}</span><span className="body3 text-ink-3">{r.admissionNo}</span></span> },
            { key: "complaint", label: "Complaint" },
            { key: "action", label: "Action taken" },
            { key: "sentHome", label: "Outcome", render: (r: Row) => <StatusPill status={r.sentHome ? "pending" : "approved"}>{r.sentHome ? "Sent home" : "Back to class"}</StatusPill> },
          ]}
        />
      )}
      {open && (
        <FormDialog
          open
          onOpenChange={(o) => {
            if (!o) {
              setOpen(false);
              setStudentId("");
            }
          }}
          title="Log infirmary visit"
          submitLabel="Log visit"
          action={logInfirmaryVisit}
          success="Visit logged and guardian notified"
          onDone={() => router.refresh()}
        >
          {(errors) => (
            <>
              <StudentPicker students={students} value={studentId} onChange={setStudentId} error={errors.studentId} />
              {studentId && (
                <Banner tone={info?.allergies || info?.medicalNotes ? "warning" : "info"} title="Health summary">
                  <ul className="body3 flex flex-col gap-1">
                    <li>Blood group: {info?.bloodGroup || "Not recorded"}</li>
                    <li>Allergies: {info?.allergies || "None recorded"}</li>
                    <li>Medical notes: {info?.medicalNotes || "None recorded"}</li>
                  </ul>
                </Banner>
              )}
              <TextArea name="complaint" label="Complaint" placeholder="Headache and fever" error={errors.complaint} required />
              <TextArea name="action" label="Action taken" placeholder="Rested for 30 minutes, gave water" error={errors.action} required />
              <Checkbox name="sentHome" label="Sent home" />
            </>
          )}
        </FormDialog>
      )}
    </div>
  );
}
