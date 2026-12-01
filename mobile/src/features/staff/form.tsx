import { GENDER_OPTIONS, type Gender } from "@campus/core/students";
import { DateField, Select, TextField, useForm } from "~/ui";

export type StaffValues = { name: string; gender: Gender | ""; designation: string; email: string; phone: string; joinedOn: string };
export const staffValues = (p: Partial<{ name: string | null; gender: Gender | null; designation: string | null; email: string | null; phone: string | null; joinedOn: string | null }> = {}): StaffValues => ({ name: p.name ?? "", gender: p.gender ?? "", designation: p.designation ?? "", email: p.email ?? "", phone: p.phone ?? "", joinedOn: p.joinedOn ?? "" });

export function StaffFields({ f, errors }: { f: ReturnType<typeof useForm<StaffValues>>; errors: Record<string, string> }) {
  return (
    <>
      <TextField label="Full name" {...f.text("name")} error={errors.name} required autoCapitalize="words" />
      <Select label="Gender" placeholder="Not set" value={f.values.gender} options={GENDER_OPTIONS} onChange={(v) => f.set("gender", v as Gender)} />
      <TextField label="Designation" placeholder="Science teacher" {...f.text("designation")} error={errors.designation} />
      <TextField label="Email" icon="mail" placeholder="teacher@school.edu.np" keyboardType="email-address" autoCapitalize="none" {...f.text("email")} error={errors.email} />
      <TextField label="Mobile" icon="phone" placeholder="98XXXXXXXX" keyboardType="phone-pad" {...f.text("phone")} error={errors.phone} />
      <DateField label="Joined on" value={f.values.joinedOn} onChange={(v) => f.set("joinedOn", v)} error={errors.joinedOn} />
    </>
  );
}
