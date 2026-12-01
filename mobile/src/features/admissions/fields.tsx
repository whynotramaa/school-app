import { View } from "react-native";
import { DateField, Select, TextField, useForm, type Option } from "~/ui";

type Gender = "" | "female" | "male" | "other";
export type ApplicantValues = { studentName: string; dob: string; gender: Gender; gradeId: string; streamId: string; previousSchool: string; address: string; guardianName: string; guardianPhone: string; guardianEmail: string };
type Form = ReturnType<typeof useForm<ApplicantValues>>;

const GENDERS = [{ value: "", label: "Not set" }, { value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }];

export const applicantValues = (a: Partial<Record<keyof ApplicantValues, string | null>> = {}): ApplicantValues => ({
  studentName: a.studentName ?? "", dob: a.dob ?? "", gender: (a.gender ?? "") as Gender, gradeId: a.gradeId ?? "", streamId: a.streamId ?? "",
  previousSchool: a.previousSchool ?? "", address: a.address ?? "", guardianName: a.guardianName ?? "", guardianPhone: a.guardianPhone ?? "", guardianEmail: a.guardianEmail ?? "",
});

export function ApplicantFields({ f, grades, streams, errors }: { f: Form; grades: Option[]; streams: Option[]; errors: Record<string, string> }) {
  return (
    <>
      <TextField label="Student's full name" placeholder="Aarav Sharma" autoCapitalize="words" {...f.text("studentName")} error={errors.studentName} required />
      <DateField label="Date of birth" value={f.values.dob} onChange={(v) => f.set("dob", v)} error={errors.dob} />
      <Select label="Gender" value={f.values.gender} options={GENDERS} onChange={(v) => f.set("gender", v as Gender)} />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}><Select label="Grade" value={f.values.gradeId} options={[{ value: "", label: "Not set" }, ...grades]} onChange={(v) => f.set("gradeId", v)} error={errors.gradeId} /></View>
        <View style={{ flex: 1 }}><Select label="Stream" value={f.values.streamId} options={[{ value: "", label: "Not set" }, ...streams]} onChange={(v) => f.set("streamId", v)} error={errors.streamId} /></View>
      </View>
      <TextField label="Previous school" placeholder="Little Angels' School" {...f.text("previousSchool")} />
      <TextField label="Address" icon="pin" placeholder="Ward 4, Jawalakhel, Lalitpur" {...f.text("address")} />
    </>
  );
}

export function ApplicantGuardianFields({ f, errors }: { f: Form; errors: Record<string, string> }) {
  return (
    <>
      <TextField label="Guardian's name" placeholder="Ramesh Sharma" autoCapitalize="words" {...f.text("guardianName")} error={errors.guardianName} required />
      <TextField label="Mobile" icon="phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...f.text("guardianPhone")} error={errors.guardianPhone} required />
      <TextField label="Email" icon="mail" placeholder="parent@example.com" keyboardType="email-address" autoCapitalize="none" {...f.text("guardianEmail")} error={errors.guardianEmail} />
    </>
  );
}
