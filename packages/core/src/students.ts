export const STUDENT_STATUS = {
  active: { pill: "approved", label: "Active", long: "Active" },
  transferred: { pill: "pending", label: "Transferred", long: "Transferred out" },
  left: { pill: "rejected", label: "Left", long: "Left" },
  alumni: { pill: "new", label: "Alumni", long: "Alumni" },
} as const;

export type StudentStatus = keyof typeof STUDENT_STATUS;
export const STUDENT_STATUSES = Object.keys(STUDENT_STATUS) as StudentStatus[];

export type Gender = "female" | "male" | "other";
export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
];
