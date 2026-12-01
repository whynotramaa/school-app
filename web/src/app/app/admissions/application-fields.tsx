"use client";

import { Select, TextField } from "@/campus";
import { BsDateField, TextArea } from "@/components/kit/fields";

export type Option = { value: string; label: string };

type Values = {
  studentName?: string;
  dob?: string | null;
  gender?: string | null;
  gradeId?: string | null;
  streamId?: string | null;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string | null;
  previousSchool?: string | null;
  address?: string | null;
};

const GENDERS = [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }];

export function ApplicantFields({ values = {}, grades, streams, errors }: { values?: Values; grades: Option[]; streams: Option[]; errors: Record<string, string> }) {
  return (
    <>
      <TextField name="studentName" label="Student's full name" placeholder="Aarav Sharma" defaultValue={values.studentName} error={errors.studentName} required />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <BsDateField name="dob" label="Date of birth" defaultValue={values.dob} error={errors.dob} />
        <Select name="gender" label="Gender" placeholder="Not set" defaultValue={values.gender ?? ""} options={GENDERS} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <Select name="gradeId" label="Grade" placeholder="Not set" defaultValue={values.gradeId ?? ""} options={grades} error={errors.gradeId} />
        <Select name="streamId" label="Stream" placeholder="Not set" defaultValue={values.streamId ?? ""} options={streams} error={errors.streamId} />
      </div>
      <TextField name="previousSchool" label="Previous school" placeholder="Little Angels' School" defaultValue={values.previousSchool ?? ""} />
      <TextField name="address" label="Address" icon="pin" placeholder="Ward 4, Jawalakhel, Lalitpur" defaultValue={values.address ?? ""} />
    </>
  );
}

export function ApplicantGuardianFields({ values = {}, errors }: { values?: Values; errors: Record<string, string> }) {
  return (
    <>
      <TextField name="guardianName" label="Guardian's name" placeholder="Ramesh Sharma" defaultValue={values.guardianName} error={errors.guardianName} required />
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-5">
        <TextField name="guardianPhone" type="tel" label="Mobile" icon="phone" placeholder="98XXXXXXXX" defaultValue={values.guardianPhone} error={errors.guardianPhone} required />
        <TextField name="guardianEmail" type="email" label="Email" icon="mail" placeholder="parent@example.com" defaultValue={values.guardianEmail ?? ""} error={errors.guardianEmail} />
      </div>
    </>
  );
}

export function NotesField({ value }: { value: string | null }) {
  return <TextArea name="notes" label="Notes" rows={4} defaultValue={value ?? ""} />;
}
