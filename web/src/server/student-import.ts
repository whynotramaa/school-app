import "server-only";
import ExcelJS from "exceljs";
import { bsToAd } from "@campus/core/bs";

export const COLUMNS = [
  { key: "admissionNo", header: "Admission no", width: 14 },
  { key: "name", header: "Student name", width: 26 },
  { key: "nameNe", header: "Name in Nepali", width: 22 },
  { key: "gender", header: "Gender", width: 10 },
  { key: "dobBs", header: "Date of birth (BS, YYYY-MM-DD)", width: 18 },
  { key: "grade", header: "Grade", width: 12 },
  { key: "section", header: "Section", width: 9 },
  { key: "rollNo", header: "Roll no", width: 9 },
  { key: "stream", header: "Stream (+2 only)", width: 14 },
  { key: "guardianName", header: "Guardian name", width: 24 },
  { key: "relation", header: "Relation", width: 12 },
  { key: "guardianPhone", header: "Guardian mobile", width: 16 },
  { key: "guardianEmail", header: "Guardian email", width: 26 },
  { key: "address", header: "Address", width: 28 },
] as const;

type Key = (typeof COLUMNS)[number]["key"];
export type RawRow = Record<Key, string>;

export type ParsedRow = {
  line: number;
  admissionNo: string | null;
  name: string;
  nameNe: string | null;
  gender: "female" | "male" | "other" | null;
  dob: string | null;
  sectionId: string;
  streamId: string | null;
  rollNo: number | null;
  guardian: { name: string; relation: string; phone: string | null; email: string | null };
  address: string | null;
};

export type RowError = { line: number; column: string; message: string };

export async function templateWorkbook() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Students");
  sheet.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.addRow({ admissionNo: "", name: "Aarav Shrestha", nameNe: "आरव श्रेष्ठ", gender: "Male", dobBs: "2072-05-14", grade: "Grade 4", section: "A", rollNo: 1, stream: "", guardianName: "Ramesh Shrestha", relation: "Father", guardianPhone: "9841000000", guardianEmail: "", address: "Jhamsikhel, Lalitpur" });
  return workbook.xlsx.writeBuffer();
}

const cellText = (value: ExcelJS.CellValue): string => {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && "text" in value) return String(value.text);
  if (typeof value === "object" && "result" in value) return String(value.result ?? "");
  return String(value).trim();
};

export async function readRows(file: File): Promise<RawRow[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(await file.arrayBuffer()) as unknown as ExcelJS.Buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  const headers = (sheet.getRow(1).values as ExcelJS.CellValue[]).map(cellText);
  const index = new Map(COLUMNS.map((c) => [c.key, headers.indexOf(c.header)]));
  const rows: RawRow[] = [];
  sheet.eachRow((row, number) => {
    if (number === 1) return;
    const values = row.values as ExcelJS.CellValue[];
    const raw = Object.fromEntries(COLUMNS.map((c) => [c.key, cellText(values[index.get(c.key) ?? -1])])) as RawRow;
    if (Object.values(raw).some(Boolean)) rows.push(raw);
  });
  return rows;
}

type Lookup = { sections: Map<string, string>; streams: Map<string, string>; existingAdmissionNos: Set<string> };

const GENDERS: Record<string, ParsedRow["gender"]> = { m: "male", male: "male", boy: "male", f: "female", female: "female", girl: "female", other: "other" };

export function validate(rows: RawRow[], lookup: Lookup) {
  const parsed: ParsedRow[] = [];
  const errors: RowError[] = [];
  const seenAdmission = new Set<string>();

  rows.forEach((raw, i) => {
    const line = i + 2;
    const fail = (column: string, message: string) => errors.push({ line, column, message });
    const before = errors.length;

    if (!raw.name) fail("Student name", "Missing");
    if (!raw.guardianName) fail("Guardian name", "Missing");
    if (!raw.guardianPhone && !raw.guardianEmail) fail("Guardian mobile", "Add a mobile or email");
    if (raw.guardianPhone && !/^[+\d\s-]{7,16}$/.test(raw.guardianPhone)) fail("Guardian mobile", `“${raw.guardianPhone}” isn't a phone number`);
    if (raw.guardianEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw.guardianEmail)) fail("Guardian email", `“${raw.guardianEmail}” isn't an email`);

    const sectionId = lookup.sections.get(`${raw.grade} ${raw.section}`.toLowerCase());
    if (!sectionId) fail("Grade", `No section “${raw.grade} ${raw.section}” in setup`);

    const streamId = raw.stream ? lookup.streams.get(raw.stream.toLowerCase()) ?? null : null;
    if (raw.stream && !streamId) fail("Stream", `No stream “${raw.stream}”`);

    const gender = raw.gender ? GENDERS[raw.gender.toLowerCase()] : null;
    if (raw.gender && !gender) fail("Gender", `Use Male, Female or Other`);

    let dob: string | null = null;
    if (raw.dobBs) {
      const match = raw.dobBs.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
      try {
        if (!match) throw new Error();
        dob = bsToAd({ year: +match[1], month: +match[2], day: +match[3] });
      } catch {
        fail("Date of birth", `“${raw.dobBs}” isn't a BS date like 2072-05-14`);
      }
    }

    const rollNo = raw.rollNo ? Number(raw.rollNo) : null;
    if (raw.rollNo && !Number.isInteger(rollNo)) fail("Roll no", "Use a whole number");

    if (raw.admissionNo) {
      if (lookup.existingAdmissionNos.has(raw.admissionNo)) fail("Admission no", `${raw.admissionNo} already belongs to another student`);
      if (seenAdmission.has(raw.admissionNo)) fail("Admission no", `${raw.admissionNo} appears twice in this sheet`);
      seenAdmission.add(raw.admissionNo);
    }

    if (errors.length > before) return;
    parsed.push({
      line,
      admissionNo: raw.admissionNo || null,
      name: raw.name,
      nameNe: raw.nameNe || null,
      gender,
      dob,
      sectionId: sectionId!,
      streamId,
      rollNo,
      guardian: { name: raw.guardianName, relation: raw.relation || "Guardian", phone: raw.guardianPhone || null, email: raw.guardianEmail?.toLowerCase() || null },
      address: raw.address || null,
    });
  });

  return { parsed, errors };
}
