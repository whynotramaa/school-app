"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Avatar, Badge, Banner, Button, Card, Checkbox, Icon, Select, StatusPill, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { formatAd, formatBs } from "@campus/core/bs";
import { addGuardian, changeSection, inviteStudent, removeDocument, setStudentStatus, unlinkGuardian, updateGuardian, updateStudent, uploadStudentDocument, uploadStudentPhoto } from "../actions";
import { GuardianFields, StudentFields, type Option } from "../student-fields";
import { STUDENT_STATUS } from "@campus/core/students";

type Student = {
  id: string;
  name: string;
  nameNe: string | null;
  admissionNo: string;
  gender: "female" | "male" | "other" | null;
  dob: string | null;
  bloodGroup: string | null;
  address: string | null;
  allergies: string | null;
  medicalNotes: string | null;
  joinedOn: string | null;
  leftOn: string | null;
  leftReason: string | null;
  houseId: string | null;
  status: "active" | "transferred" | "left" | "alumni";
  email: string | null;
  userId: string | null;
};

type Guardian = { linkId: string; id: string; relation: string; isPrimary: boolean; name: string; phone: string | null; email: string | null; occupation: string | null };

type Props = {
  canEdit: boolean;
  justLinkedSibling: boolean;
  student: Student;
  photoUrl: string | null;
  enrollment: { sectionId: string; streamId: string | null; rollNo: number | null } | null;
  sectionLabel: string | null;
  guardians: Guardian[];
  siblings: { id: string; name: string }[];
  documents: { id: string; name: string; size: number; url: string }[];
  sections: (Option & { plusTwo: boolean })[];
  streams: Option[];
  houses: Option[];
  children: React.ReactNode;
};

type DialogKind = "edit" | "section" | "status" | "guardian" | "document" | "invite" | null;


export function StudentDetail(props: Props) {
  const { canEdit, student, guardians, siblings, documents, sections, streams, houses, enrollment } = props;
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);
  const [newSection, setNewSection] = useState(enrollment?.sectionId ?? sections[0]?.value ?? "");
  const photoInput = useRef<HTMLInputElement>(null);
  const photo = useAction(uploadStudentPhoto, { success: "Photo updated" });
  const close = () => setDialog(null);

  const facts: [string, React.ReactNode][] = [
    ["Name in Nepali", student.nameNe],
    ["Gender", student.gender && student.gender[0].toUpperCase() + student.gender.slice(1)],
    ["Date of birth", student.dob && <span title={`${formatAd(student.dob)} AD`}>{formatBs(student.dob)}</span>],
    ["Joined", student.joinedOn && formatBs(student.joinedOn)],
    ["Blood group", student.bloodGroup],
    ["House", houses.find((h) => h.value === student.houseId)?.label],
    ["Address", student.address],
    ["App access", student.userId ? "Signed in" : student.email ? `Invited, ${student.email}` : null],
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside className="flex flex-col gap-5">
        <Card className="flex flex-col items-center p-6 text-center">
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => photoInput.current?.click()}
            className="group relative rounded-full"
            aria-label={canEdit ? "Change photo" : undefined}
          >
            {props.photoUrl ? <img src={props.photoUrl} alt="" className="size-24 rounded-full object-cover outline outline-1 -outline-offset-1 outline-line" /> : <Avatar name={student.name} size={96} />}
            {canEdit && (
              <span className="absolute inset-0 grid place-items-center rounded-full bg-ink/50 text-bg opacity-0 transition-opacity group-hover:opacity-100">
                <Icon name="camera" size={24} />
              </span>
            )}
          </button>
          <input
            ref={photoInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) photo.run({ id: student.id, photo: file });
            }}
          />
          <h2 className="title1 mt-4">{student.name}</h2>
          <p className="body3 mt-1.5 text-ink-2">{props.sectionLabel ?? "Not placed this year"}</p>
          <div className="mt-3"><StatusPill status={STUDENT_STATUS[student.status].pill}>{STUDENT_STATUS[student.status].long}</StatusPill></div>
          {canEdit && (
            <div className="mt-6 flex w-full flex-col gap-2.5">
              <Button variant="secondary" block icon="edit" onClick={() => setDialog("edit")}>Edit details</Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" size="sm" icon="swap" onClick={() => setDialog("section")}>Move</Button>
                <Button variant="ghost" size="sm" icon="logout" onClick={() => setDialog("status")}>{student.status === "active" ? "Leaving" : "Status"}</Button>
              </div>
              {!student.userId && student.status === "active" && <Button variant="ghost" size="sm" icon="phone" onClick={() => setDialog("invite")}>{student.email ? "Resend app invite" : "Invite to app"}</Button>}
            </div>
          )}
        </Card>
        <Card className="p-0">
          <dl className="divide-y divide-line">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 px-5 py-3.5">
                <dt className="body3 text-ink-2">{label}</dt>
                <dd className="body2 text-right">{value || <span className="text-ink-3">—</span>}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </aside>

      <div className="flex min-w-0 flex-col gap-10">
        {props.justLinkedSibling && <Banner tone="success" title="Sibling linked">This guardian already had a child at the school, so the two are now linked as siblings.</Banner>}
        {student.status !== "active" && (
          <Banner tone="warning" title={`${STUDENT_STATUS[student.status].long} on ${formatBs(student.leftOn)}`}>{student.leftReason ?? "No reason recorded."}</Banner>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="title2">Guardians</h2>
            {canEdit && <Button size="sm" variant="ghost" icon="plus" onClick={() => setDialog("guardian")}>Add guardian</Button>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {guardians.map((g) => (
              <Card key={g.linkId} className="flex gap-3">
                <Avatar name={g.name} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="label1 truncate">{g.name}</span>
                    {g.isPrimary && <Badge tone="brand">Primary</Badge>}
                  </div>
                  <div className="body3 mt-0.5 text-ink-2">{g.relation}{g.occupation ? ` · ${g.occupation}` : ""}</div>
                  <div className="mt-3 flex flex-col gap-1.5">
                    {g.phone && <a href={`tel:${g.phone}`} className="body3 cp-num inline-flex items-center gap-1.5 hover:text-brand-text"><Icon name="phone" size={14} />{g.phone}</a>}
                    {g.email && <a href={`mailto:${g.email}`} className="body3 inline-flex items-center gap-1.5 truncate hover:text-brand-text"><Icon name="mail" size={14} />{g.email}</a>}
                  </div>
                </div>
                {canEdit && <RowMenu label={g.name} onEdit={() => setEditingGuardian(g)} remove={{ action: (i) => unlinkGuardian({ id: i.id }), id: g.linkId, what: "Guardian" }} />}
              </Card>
            ))}
          </div>
          {siblings.length > 0 && (
            <p className="body3 mt-3 flex flex-wrap items-center gap-2 text-ink-2">
              <Icon name="users" size={16} /> Siblings at school:
              {siblings.map((s) => <Link key={s.id} href={`/app/students/${s.id}`} className="label2 text-brand-text hover:underline">{s.name}</Link>)}
            </p>
          )}
        </section>

        {(student.allergies || student.medicalNotes) && (
          <section>
            <h2 className="title2 mb-4">Health</h2>
            <Banner tone="warning" title={student.allergies ? `Allergies: ${student.allergies}` : "Medical notes"}>{student.medicalNotes}</Banner>
          </section>
        )}

        {props.children}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="title2">Documents</h2>
            {canEdit && <Button size="sm" variant="ghost" icon="upload" onClick={() => setDialog("document")}>Upload</Button>}
          </div>
          {documents.length === 0 ? (
            <Card variant="sunken" className="body2 py-8 text-center text-ink-2">Birth certificate, transfer letter and previous marksheets live here.</Card>
          ) : (
            <ul className="cp-card divide-y divide-line p-0">
              {documents.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Icon name="file" size={20} className="text-ink-2" />
                  <a href={d.url} target="_blank" rel="noreferrer" className="label1 flex-1 truncate hover:text-brand-text">{d.name}</a>
                  <span className="body3 cp-num text-ink-3">{Math.max(1, Math.round(d.size / 1024))} KB</span>
                  {canEdit && <RowMenu label={d.name} remove={{ action: removeDocument, id: d.id, what: "Document" }} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <FormDialog open={dialog === "edit"} onOpenChange={close} title="Edit student" submitLabel="Save changes" success="Student updated" wide action={updateStudent}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={student.id} />
            <StudentFields student={student} houses={houses} errors={errors} />
          </>
        )}
      </FormDialog>

      <FormDialog open={dialog === "section"} onOpenChange={close} title="Move to another section" description="Attendance and marks already recorded stay with the old section." submitLabel="Move student" success="Section changed" action={changeSection}>
        {(errors) => (
          <>
            <input type="hidden" name="studentId" value={student.id} />
            <Select name="sectionId" label="Section" value={newSection} onChange={(e) => setNewSection(e.target.value)} options={sections} error={errors.sectionId} />
            {sections.find((s) => s.value === newSection)?.plusTwo && <Select name="streamId" label="Stream" defaultValue={enrollment?.streamId ?? ""} options={streams} />}
            <TextField name="rollNo" label="Roll no." inputMode="numeric" defaultValue={enrollment?.rollNo ?? ""} error={errors.rollNo} />
          </>
        )}
      </FormDialog>

      <FormDialog open={dialog === "status"} onOpenChange={close} title="Update enrollment status" submitLabel="Save status" success="Status updated" action={setStudentStatus}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={student.id} />
            <Select
              name="status"
              label="Status"
              defaultValue={student.status === "active" ? "transferred" : student.status}
              options={[{ value: "transferred", label: "Transferred to another school" }, { value: "left", label: "Left school" }, { value: "alumni", label: "Graduated (alumni)" }, { value: "active", label: "Active again" }]}
            />
            <BsDateField name="leftOn" label="Effective date" defaultValue={student.leftOn} error={errors.leftOn} />
            <TextArea name="leftReason" label="Reason or destination school" rows={2} defaultValue={student.leftReason ?? ""} />
          </>
        )}
      </FormDialog>

      <FormDialog open={dialog === "guardian"} onOpenChange={close} title="Add guardian" submitLabel="Add guardian" success="Guardian added" action={addGuardian}>
        {(errors) => (
          <>
            <input type="hidden" name="studentId" value={student.id} />
            <GuardianFields errors={errors} />
            <Checkbox name="isPrimary" label="Make primary contact" description="The primary guardian gets absence alerts and fee reminders first." />
          </>
        )}
      </FormDialog>

      <FormDialog open={!!editingGuardian} onOpenChange={(o) => !o && setEditingGuardian(null)} title="Edit guardian" submitLabel="Save guardian" success="Guardian updated" action={updateGuardian}>
        {(errors) =>
          editingGuardian && (
            <>
              <input type="hidden" name="id" value={editingGuardian.id} />
              <input type="hidden" name="studentId" value={student.id} />
              <GuardianFields guardian={editingGuardian} errors={errors} />
            </>
          )
        }
      </FormDialog>

      <FormDialog open={dialog === "invite"} onOpenChange={close} title="Invite to the Campus app" description="The student signs in with a code sent to this email and sees their timetable, homework, results, fees and bus." submitLabel="Send invite" success="Invitation sent" action={inviteStudent}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={student.id} />
            <TextField name="email" type="email" label="Student's email" defaultValue={student.email ?? ""} error={errors.email} required />
          </>
        )}
      </FormDialog>

      <FormDialog open={dialog === "document"} onOpenChange={close} title="Upload document" submitLabel="Upload" success="Document uploaded" action={uploadStudentDocument}>
        {(errors) => (
          <>
            <input type="hidden" name="studentId" value={student.id} />
            <TextField name="name" label="Document name" placeholder="Birth certificate" error={errors.name} required />
            <input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp" required className="body3 text-ink-2 file:mr-3 file:h-8 file:cursor-pointer file:rounded-full file:border file:border-line-2 file:bg-transparent file:px-3 file:text-xs file:font-medium file:text-ink" />
            <p className="body3 text-ink-2">PDF or image, up to 10 MB.</p>
          </>
        )}
      </FormDialog>
    </div>
  );
}
