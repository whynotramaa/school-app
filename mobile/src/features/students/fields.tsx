import { DateField, Select, TextField, type Option } from "~/ui";

export const RELATIONS = ["Father", "Mother", "Guardian", "Grandparent", "Uncle", "Aunt", "Sibling"].map((r) => ({ value: r, label: r }));
const GENDERS = [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }];
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => ({ value: b, label: b }));

type Gender = "" | "female" | "male" | "other";
export type StudentValues = { name: string; nameNe: string; gender: Gender; dob: string; admissionNo: string; bloodGroup: string; address: string; allergies: string; medicalNotes: string; joinedOn: string; houseId: string };
export type GuardianValues = { name: string; relation: string; phone: string; email: string; occupation: string };

export const studentValues = (s: Partial<Record<keyof StudentValues, string | null>> = {}): StudentValues => ({
  name: s.name ?? "", nameNe: s.nameNe ?? "", gender: (s.gender ?? "") as Gender, dob: s.dob ?? "", admissionNo: s.admissionNo ?? "", bloodGroup: s.bloodGroup ?? "",
  address: s.address ?? "", allergies: s.allergies ?? "", medicalNotes: s.medicalNotes ?? "", joinedOn: s.joinedOn ?? "", houseId: s.houseId ?? "",
});

export const guardianValues = (g: Partial<Record<keyof GuardianValues, string | null>> = {}): GuardianValues => ({ name: g.name ?? "", relation: g.relation ?? "Father", phone: g.phone ?? "", email: g.email ?? "", occupation: g.occupation ?? "" });

type Bind<T> = { values: T; set: <K extends keyof T>(k: K, v: T[K]) => void };

export function StudentFields({ f, houses, errors }: { f: Bind<StudentValues>; houses: Option[]; errors: Record<string, string> }) {
  const t = (k: Exclude<keyof StudentValues, "gender">) => ({ value: f.values[k], onChangeText: (v: string) => f.set(k, v) });
  return (
    <>
      <TextField label="Full name" {...t("name")} error={errors.name} required autoCapitalize="words" />
      <TextField label="Name in Nepali" placeholder="पूरा नाम" {...t("nameNe")} error={errors.nameNe} />
      <Select label="Gender" placeholder="Not set" value={f.values.gender} options={GENDERS} onChange={(v) => f.set("gender", v as Gender)} />
      <DateField label="Date of birth" value={f.values.dob} onChange={(v) => f.set("dob", v)} error={errors.dob} />
      <TextField label="Admission no." placeholder="Automatic" {...t("admissionNo")} error={errors.admissionNo} />
      <DateField label="Joined on" value={f.values.joinedOn} onChange={(v) => f.set("joinedOn", v)} error={errors.joinedOn} />
      <Select label="Blood group" placeholder="Unknown" value={f.values.bloodGroup} options={BLOOD} onChange={(v) => f.set("bloodGroup", v)} />
      {houses.length > 0 && <Select label="House" placeholder="None" value={f.values.houseId} options={houses} onChange={(v) => f.set("houseId", v)} />}
      <TextField label="Address" {...t("address")} error={errors.address} />
      <TextField label="Allergies" {...t("allergies")} multiline />
      <TextField label="Medical notes" {...t("medicalNotes")} multiline />
    </>
  );
}

export function GuardianFields({ g, onChange, errors, prefix = "guardian." }: { g: GuardianValues; onChange: (g: GuardianValues) => void; errors: Record<string, string>; prefix?: string }) {
  const t = (k: keyof GuardianValues) => ({ value: g[k], onChangeText: (v: string) => onChange({ ...g, [k]: v }) });
  return (
    <>
      <TextField label="Guardian's name" {...t("name")} error={errors[`${prefix}name`]} required autoCapitalize="words" />
      <Select label="Relation" value={g.relation} options={RELATIONS} onChange={(v) => onChange({ ...g, relation: v })} error={errors[`${prefix}relation`]} />
      <TextField label="Mobile" icon="phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...t("phone")} error={errors[`${prefix}phone`]} hint="We link siblings who share this number." />
      <TextField label="Email" icon="mail" placeholder="parent@example.com" keyboardType="email-address" autoCapitalize="none" {...t("email")} error={errors[`${prefix}email`]} />
      <TextField label="Occupation" {...t("occupation")} />
    </>
  );
}
