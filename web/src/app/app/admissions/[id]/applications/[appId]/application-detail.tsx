"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banner, Button, Select, StatusPill, Switch, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { Confirm } from "@/components/kit/confirm";
import { FormDialog } from "@/components/kit/form-dialog";
import { useAction } from "@/components/kit/use-action";
import { STAGE_LABEL, STAGE_PILL, type Stage } from "@campus/core/admissions";
import { admitApplication, moveStage, saveApplication, saveTest, setScholarship } from "../../../actions";
import { ApplicantFields, ApplicantGuardianFields, NotesField, type Option } from "../../../application-fields";

type App = {
  id: string;
  stage: Stage;
  studentName: string;
  dob: string | null;
  gender: string | null;
  gradeId: string | null;
  streamId: string | null;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  previousSchool: string | null;
  address: string | null;
  testOn: string | null;
  testScore: number | null;
  scholarship: boolean;
  notes: string | null;
  studentId: string | null;
};

type SectionOption = Option & { gradeId: string; plusTwo: boolean };

function Group({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-6 border-b border-line py-10 first:pt-2 last:border-b-0 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="lg:pt-1">
        <h2 className="title2">{title}</h2>
        <p className="body2 mt-2 max-w-sm text-ink-2">{description}</p>
      </div>
      <div className="cp-card flex flex-col gap-6 p-6 sm:p-8">{children}</div>
    </section>
  );
}

export function ApplicationDetail({ cycleId, app, testDate, testTime, scholarshipSeats, grades, streams, sections }: {
  cycleId: string;
  app: App;
  testDate: string | null;
  testTime: string;
  scholarshipSeats: number;
  grades: Option[];
  streams: Option[];
  sections: SectionOption[];
}) {
  const router = useRouter();
  const [admitting, setAdmitting] = useState(false);
  const stage = useAction(moveStage, { success: "Stage updated" });
  const details = useAction(saveApplication, { success: "Application saved" });
  const test = useAction(saveTest, { success: "Test saved" });
  const scholarship = useAction(setScholarship, { success: "Scholarship updated" });
  const closed = app.stage === "admitted" || app.stage === "declined";
  const move = (next: Stage) => stage.run({ id: app.id, stage: next });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-4">
        <StatusPill status={STAGE_PILL[app.stage]}>{STAGE_LABEL[app.stage]}</StatusPill>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {app.stage === "declined" && <Button variant="secondary" onClick={() => move("applied")}>Reopen</Button>}
          {!closed && app.stage !== "offer" && <Button variant="secondary" onClick={() => move("offer")}>Make offer</Button>}
          {!closed && (
            <Confirm
              title={`Decline ${app.studentName}?`}
              body={app.guardianEmail ? "The guardian will be emailed that the application was declined." : "This moves the application to declined."}
              confirmLabel="Decline"
              danger
              onConfirm={() => move("declined")}
              trigger={(open) => <Button variant="danger" onClick={open}>Decline</Button>}
            />
          )}
          {!closed && <Button onClick={() => setAdmitting(true)}>Admit</Button>}
        </div>
      </div>

      {app.studentId && (
        <Banner tone="success" action={<Link href={`/app/students/${app.studentId}`} className="cp-btn cp-btn--secondary cp-btn--sm">Open student</Link>}>
          Admitted and placed. The student record was created from this application.
        </Banner>
      )}

      <form onSubmit={details.onSubmit}>
        <input type="hidden" name="id" value={app.id} />
        <Group title="Applicant" description="The student as the guardian described them. Admitting copies these details to the student record.">
          <ApplicantFields values={app} grades={grades} streams={streams} errors={details.errors} />
        </Group>
        <Group title="Guardian" description="Gets an email at every stage change when an address is on file.">
          <ApplicantGuardianFields values={app} errors={details.errors} />
        </Group>
        <Group title="Notes" description="Internal. Guardians never see these.">
          <NotesField value={app.notes} />
          <div>
            <Button type="submit" loading={details.pending}>Save changes</Button>
          </div>
        </Group>
      </form>

      <form onSubmit={test.onSubmit}>
        <input type="hidden" name="id" value={app.id} />
        <Group title="Entrance test" description="Scheduling a test moves the application to test scheduled. A score moves it to result.">
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
            <BsDateField name="testDate" label="Test date" defaultValue={testDate} error={test.errors.testDate} />
            <TextField name="testTime" type="time" label="Time" defaultValue={testTime} error={test.errors.testTime} />
          </div>
          <TextField name="testScore" label="Score" inputMode="decimal" placeholder="78.5" defaultValue={app.testScore ?? ""} error={test.errors.testScore} />
          <div>
            <Button type="submit" loading={test.pending}>Save test</Button>
          </div>
        </Group>
      </form>

      <Group title="Scholarship" description={`${scholarshipSeats} scholarship ${scholarshipSeats === 1 ? "seat" : "seats"} in this cycle. Awards beyond that are refused.`}>
        <Switch label="Awarded a scholarship" checked={app.scholarship} onChange={(e) => scholarship.run({ id: app.id, scholarship: e.target.checked })} />
      </Group>

      {admitting && <AdmitDialog app={app} sections={sections} streams={streams} onOpenChange={setAdmitting} onDone={(id) => router.push(`/app/students/${id}`)} />}
    </div>
  );
}

function AdmitDialog({ app, sections, streams, onOpenChange, onDone }: { app: App; sections: SectionOption[]; streams: Option[]; onOpenChange: (open: boolean) => void; onDone: (studentId: string) => void }) {
  const matching = sections.filter((s) => !app.gradeId || s.gradeId === app.gradeId);
  const options = matching.length ? matching : sections;
  const [sectionId, setSectionId] = useState(options[0]?.value ?? "");
  const plusTwo = sections.find((s) => s.value === sectionId)?.plusTwo;
  return (
    <FormDialog
      open
      onOpenChange={onOpenChange}
      title={`Admit ${app.studentName}`}
      description="Creates the student record, links the guardian and places the student in a section for the current year."
      submitLabel="Admit student"
      success="Student admitted"
      action={admitApplication}
      onDone={(r) => onDone(r.studentId)}
    >
      {(errors) => (
        <>
          <input type="hidden" name="id" value={app.id} />
          <Select name="sectionId" label="Section" value={sectionId} onChange={(e) => setSectionId(e.target.value)} options={options} error={errors.sectionId} />
          {plusTwo && <Select name="streamId" label="Stream" placeholder="Not set" defaultValue={app.streamId ?? ""} options={streams} />}
          <TextField name="rollNo" label="Roll no." inputMode="numeric" placeholder="Next free number" error={errors.rollNo} />
        </>
      )}
    </FormDialog>
  );
}
