"use client";

import { useState } from "react";
import { Avatar, Banner, Button, Card, Checkbox, EmptyState, Select, StatusPill, Tag, TextField } from "@/campus";
import { BsDateField } from "@/components/kit/fields";
import { FormDialog } from "@/components/kit/form-dialog";
import { RowMenu } from "@/components/kit/row-menu";
import { useAction } from "@/components/kit/use-action";
import { formatBs } from "@campus/core/bs";
import { ROLES, roleOptions, type Role } from "@campus/core/roles";
import { GENDER_OPTIONS, type Gender } from "@campus/core/students";
import { assignTeaching, changeRole, sendStaffInvite, setStaffStatus, unassignTeaching, updateStaff } from "../actions";

type Option = { value: string; label: string };
type Person = { id: string; name: string; gender: Gender | null; email: string | null; phone: string | null; designation: string | null; joinedOn: string | null; status: "active" | "on_leave" | "left"; role: Role | null; alsoTeaches?: boolean; access: "member" | "invited" | "none" };

export function StaffDetail({ person, isSelf, canManage, isOwner, classTeacherOf, assignments, sectionOptions, subjectOptions }: {
  person: Person;
  isSelf: boolean;
  canManage: boolean;
  isOwner: boolean;
  classTeacherOf: string[];
  assignments: { id: string; section: string; subject: string }[];
  sectionOptions: Option[];
  subjectOptions: Option[];
}) {
  const [dialog, setDialog] = useState<"edit" | "assign" | null>(null);
  const [role, setRole] = useState<string>(person.role ?? "teacher");
  const [teaches, setTeaches] = useState(!!person.alsoTeaches);
  const leader = role === "owner" || role === "principal";
  const roleChange = useAction(changeRole, { success: "Role updated" });
  const inviteAction = useAction(sendStaffInvite, { success: `Invitation sent to ${person.email}` });
  const status = useAction(setStaffStatus, { success: "Status updated" });

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside className="flex flex-col gap-5">
        <Card className="flex flex-col items-center p-6 text-center">
          <Avatar name={person.name} size={88} status={person.status === "on_leave" ? "away" : undefined} />
          <h2 className="title1 mt-4">{person.name}</h2>
          <p className="body3 mt-1.5 text-ink-2">{person.designation ?? "Staff"}</p>
          {person.status !== "active" && <div className="mt-3"><StatusPill status={person.status === "left" ? "rejected" : "pending"}>{person.status === "left" ? "Former staff" : "On leave"}</StatusPill></div>}
          <Button variant="secondary" block icon="edit" className="mt-5" onClick={() => setDialog("edit")}>Edit details</Button>
        </Card>
        <Card className="p-0">
          <dl className="divide-y divide-line">
            {([["Email", person.email], ["Mobile", person.phone], ["Joined", person.joinedOn && formatBs(person.joinedOn)]] as const).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 px-5 py-3.5">
                <dt className="body3 text-ink-2">{label}</dt>
                <dd className="body2 truncate">{value || <span className="text-ink-3">—</span>}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </aside>

      <div className="flex min-w-0 flex-col gap-10">
        {canManage && !isSelf && (
          <section className="cp-card flex flex-col gap-4">
            <h2 className="title2">Access</h2>
            {person.access === "member" ? (
              <div className="flex flex-wrap items-end gap-3">
                <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)} options={roleOptions(isOwner)} className="w-64" />
                <Button variant="secondary" disabled={role === person.role && (!leader || teaches === !!person.alsoTeaches)} loading={roleChange.pending} onClick={() => roleChange.run({ id: person.id, role, alsoTeaches: leader && teaches })}>Change role</Button>
                {leader && <Checkbox label="Also teaches classes" checked={teaches} onChange={(e) => setTeaches(e.target.checked)} />}
              </div>
            ) : person.access === "invited" ? (
              <Banner tone="info" title="Invitation sent" action={<Button size="sm" variant="secondary" loading={inviteAction.pending} onClick={() => inviteAction.run({ id: person.id, role: person.role ?? "teacher" })}>Send again</Button>}>
                Waiting for {person.email} to accept as {person.role ? ROLES[person.role] : "staff"}.
              </Banner>
            ) : (
              <div className="flex flex-wrap items-end gap-3">
                <Select label="Invite as" value={role} onChange={(e) => setRole(e.target.value)} options={roleOptions(isOwner)} className="w-64" />
                <Button disabled={!person.email} loading={inviteAction.pending} onClick={() => inviteAction.run({ id: person.id, role })}>Send invitation</Button>
                {!person.email && <p className="body3 w-full text-ink-2">Add an email address to invite {person.name}.</p>}
              </div>
            )}
            <div className="flex flex-wrap gap-3 border-t border-line pt-5">
              {person.status === "active" && <Button size="sm" variant="ghost" onClick={() => status.run({ id: person.id, status: "on_leave" })}>Mark on long leave</Button>}
              {person.status !== "active" && <Button size="sm" variant="ghost" onClick={() => status.run({ id: person.id, status: "active" })}>Mark active</Button>}
              {person.status !== "left" && <Button size="sm" variant="ghost" className="!text-error-text" onClick={() => status.run({ id: person.id, status: "left" })}>Mark as left and remove access</Button>}
            </div>
          </section>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="title2">Teaching this year</h2>
            {canManage && <Button size="sm" variant="ghost" icon="plus" onClick={() => setDialog("assign")}>Assign class</Button>}
          </div>
          {classTeacherOf.length > 0 && <p className="body2 mb-3">Class teacher of {classTeacherOf.map((c) => <Tag key={c} module="attendance">{c}</Tag>)}</p>}
          {assignments.length === 0 ? (
            <Card variant="sunken"><EmptyState module="homework" title="No classes yet" body="Assign the sections and subjects this person teaches. Attendance, homework and marks follow from it." /></Card>
          ) : (
            <ul className="cp-card divide-y divide-line p-0">
              {assignments.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Tag module="academics">{a.section}</Tag>
                  <span className="label1 flex-1">{a.subject}</span>
                  {canManage && <RowMenu label={`${a.subject} in ${a.section}`} remove={{ action: unassignTeaching, id: a.id, what: "Class" }} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <FormDialog open={dialog === "edit"} onOpenChange={() => setDialog(null)} title="Edit staff member" submitLabel="Save" success="Saved" action={updateStaff}>
        {(errors) => (
          <>
            <input type="hidden" name="id" value={person.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="name" label="Full name" defaultValue={person.name} error={errors.name} required />
              <TextField name="designation" label="Designation" defaultValue={person.designation ?? ""} />
            </div>
            <Select name="gender" label="Gender" placeholder="Not set" defaultValue={person.gender ?? ""} options={GENDER_OPTIONS} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="email" type="email" label="Email" defaultValue={person.email ?? ""} error={errors.email} />
              <TextField name="phone" type="tel" label="Mobile" defaultValue={person.phone ?? ""} />
            </div>
            <BsDateField name="joinedOn" label="Joined on" defaultValue={person.joinedOn} />
          </>
        )}
      </FormDialog>

      <FormDialog open={dialog === "assign"} onOpenChange={() => setDialog(null)} title="Assign a class" submitLabel="Assign" success="Class assigned" action={assignTeaching}>
        {(errors) => (
          <>
            <input type="hidden" name="staffId" value={person.id} />
            <Select name="sectionId" label="Section" options={sectionOptions} error={errors.sectionId} />
            <Select name="subjectId" label="Subject" options={subjectOptions} error={errors.subjectId} hint="If someone else teaches this subject in the section, they're replaced." />
          </>
        )}
      </FormDialog>
    </div>
  );
}
