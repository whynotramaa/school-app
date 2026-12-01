"use client";

import { Select, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";

export type Option = { value: string; label: string };

export const RELATIONS = ["Father", "Mother", "Guardian", "Grandparent", "Uncle", "Aunt", "Sibling"].map((r) => ({ value: r, label: r }));

type Student = {
  name?: string;
  nameNe?: string | null;
  gender?: string | null;
  dob?: string | null;
  admissionNo?: string;
  bloodGroup?: string | null;
  address?: string | null;
  allergies?: string | null;
  medicalNotes?: string | null;
  joinedOn?: string | null;
  houseId?: string | null;
};

export function StudentFields({ student = {}, houses, errors }: { student?: Student; houses: Option[]; errors: Record<string, string> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Full name" defaultValue={student.name} error={errors.name} required autoFocus />
        <TextField name="nameNe" label="Name in Nepali" lang="ne" placeholder="पूरा नाम" defaultValue={student.nameNe ?? ""} error={errors.nameNe} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Select name="gender" label="Gender" placeholder="Not set" defaultValue={student.gender ?? ""} options={[{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }]} />
        <BsDateField name="dob" label="Date of birth" defaultValue={student.dob} error={errors.dob} />
        <TextField name="admissionNo" label="Admission no." placeholder="Automatic" defaultValue={student.admissionNo} error={errors.admissionNo} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <BsDateField name="joinedOn" label="Joined on" defaultValue={student.joinedOn} error={errors.joinedOn} />
        <Select name="bloodGroup" label="Blood group" placeholder="Unknown" defaultValue={student.bloodGroup ?? ""} options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} />
        <Select name="houseId" label="House" placeholder="None" defaultValue={student.houseId ?? ""} options={houses} />
      </div>
      <TextField name="address" label="Address" defaultValue={student.address ?? ""} error={errors.address} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextArea name="allergies" label="Allergies" rows={2} defaultValue={student.allergies ?? ""} />
        <TextArea name="medicalNotes" label="Medical notes" rows={2} defaultValue={student.medicalNotes ?? ""} />
      </div>
    </>
  );
}

export function GuardianFields({ guardian = {}, errors }: { guardian?: { name?: string; relation?: string; phone?: string | null; email?: string | null; occupation?: string | null }; errors: Record<string, string> }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <TextField name="guardian.name" label="Guardian's name" defaultValue={guardian.name} error={errors["guardian.name"]} required />
        <Select name="guardian.relation" label="Relation" defaultValue={guardian.relation ?? "Father"} options={RELATIONS} error={errors["guardian.relation"]} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="guardian.phone" type="tel" label="Mobile" icon="phone" placeholder="98XXXXXXXX" defaultValue={guardian.phone ?? ""} error={errors["guardian.phone"]} hint="We link siblings who share this number." />
        <TextField name="guardian.email" type="email" label="Email" icon="mail" placeholder="parent@example.com" defaultValue={guardian.email ?? ""} error={errors["guardian.email"]} />
      </div>
      <TextField name="guardian.occupation" label="Occupation" defaultValue={guardian.occupation ?? ""} />
    </>
  );
}
