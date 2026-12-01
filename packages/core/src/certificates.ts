export type CertificateKind = "character" | "transfer" | "bonafide" | "marksheet";

export type FieldSpec = { key: string; label: string; multiline?: boolean };

const person: FieldSpec[] = [
  { key: "studentName", label: "Student name" },
  { key: "fatherName", label: "Father's name" },
  { key: "motherName", label: "Mother's name" },
  { key: "dobBs", label: "Date of birth (BS)" },
  { key: "dobAd", label: "Date of birth (AD)" },
  { key: "grade", label: "Class" },
  { key: "admissionNo", label: "Admission no." },
];

export const KINDS: Record<CertificateKind, { label: string; title: string; prefix: string; fields: FieldSpec[] }> = {
  character: {
    label: "Character certificate",
    title: "Character Certificate",
    prefix: "CC",
    fields: [...person, { key: "yearsAttended", label: "Years attended" }, { key: "conduct", label: "Conduct" }],
  },
  transfer: {
    label: "Transfer certificate",
    title: "Transfer Certificate",
    prefix: "TC",
    fields: [...person, { key: "yearsAttended", label: "Years attended" }, { key: "conduct", label: "Conduct" }, { key: "leftOnBs", label: "Date of leaving (BS)" }, { key: "leavingReason", label: "Reason for leaving", multiline: true }],
  },
  bonafide: {
    label: "Bonafide letter",
    title: "Bonafide Certificate",
    prefix: "BL",
    fields: [...person, { key: "yearsAttended", label: "Studying since" }, { key: "purpose", label: "Purpose", multiline: true }],
  },
  marksheet: {
    label: "Marksheet copy",
    title: "Marksheet",
    prefix: "MS",
    fields: [...person, { key: "examName", label: "Exam" }],
  },
};

export const KIND_OPTIONS = (Object.keys(KINDS) as CertificateKind[]).map((k) => ({ value: k, label: KINDS[k].label }));

export const serialLabel = (kind: CertificateKind, serial: number) => `${KINDS[kind].prefix}-${String(serial).padStart(4, "0")}`;

export type MarksheetRow = { name: string; theory: string; practical: string; total: string; full: string; letter: string; gpa: string };

export function certificateParagraphs(kind: CertificateKind, b: Record<string, string>): string[] {
  const parents = [b.fatherName, b.motherName].filter(Boolean).join(" and ");
  const born = b.dobBs ? `, born on ${b.dobBs} BS (${b.dobAd} AD)` : "";
  const lead = `This is to certify that ${b.studentName}${parents ? `, child of ${parents}` : ""}${born}`;
  const years = b.yearsAttended || "the dates on record";
  if (kind === "character") return [`${lead}, was a student of this school from ${years} and last studied in ${b.grade} (admission no. ${b.admissionNo}). During this period the student's conduct and character were ${b.conduct || "good"}. We wish the student every success.`];
  if (kind === "transfer")
    return [
      `${lead}, studied in this school from ${years} and last studied in ${b.grade} (admission no. ${b.admissionNo}). The student's conduct was ${b.conduct || "good"}.`,
      `The student left the school${b.leftOnBs ? ` on ${b.leftOnBs} BS` : ""}${b.leavingReason ? `. Reason for leaving: ${b.leavingReason}` : ""}. All dues have been cleared and the student is free to join another school.`,
    ];
  if (kind === "bonafide") return [`${lead}, is a bonafide student of this school${b.yearsAttended ? ` since ${b.yearsAttended}` : ""} and is currently studying in ${b.grade} (admission no. ${b.admissionNo}). This letter is issued on request for the purpose of ${b.purpose}.`];
  return [`Overall GPA ${b.gpa || "not available"}, grade ${b.letter}, ${b.percent}%${b.rank ? `, rank ${b.rank}` : ""}. This is a true copy of the published result.`];
}
