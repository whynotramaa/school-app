import "server-only";
import type { Tx } from "@/db";
import { academicYears, grades, gradingScales, leaveTypes, levels, periods, streams } from "@/db/schema";
import { bsMonthEnd, bsMonthStart } from "@campus/core/bs";

export const NEB_BANDS = [
  { min: 90, letter: "A+", gpa: 4.0, remark: "Outstanding" },
  { min: 80, letter: "A", gpa: 3.6, remark: "Excellent" },
  { min: 70, letter: "B+", gpa: 3.2, remark: "Very good" },
  { min: 60, letter: "B", gpa: 2.8, remark: "Good" },
  { min: 50, letter: "C+", gpa: 2.4, remark: "Satisfactory" },
  { min: 40, letter: "C", gpa: 2.0, remark: "Acceptable" },
  { min: 35, letter: "D", gpa: 1.6, remark: "Basic" },
];

const STRUCTURE = [
  { name: "Pre-primary", kind: "pre_primary", grades: ["Nursery", "LKG", "UKG"] },
  { name: "Basic", kind: "basic", grades: ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8"] },
  { name: "Secondary", kind: "secondary", grades: ["Grade 9", "Grade 10"] },
  { name: "+2", kind: "plus_two", grades: ["Grade 11", "Grade 12"] },
] as const;

const PERIODS = [
  ["Period 1", "10:00", "10:45"],
  ["Period 2", "10:45", "11:30"],
  ["Period 3", "11:30", "12:15"],
  ["Lunch", "12:15", "12:45", true],
  ["Period 4", "12:45", "13:30"],
  ["Period 5", "13:30", "14:15"],
  ["Period 6", "14:15", "15:00"],
  ["Period 7", "15:00", "15:45"],
] as const;

export async function seedSchoolDefaults(tx: Tx, schoolId: string, bsYear: number) {
  await tx.insert(academicYears).values({
    schoolId,
    bsYear,
    startsOn: bsMonthStart(bsYear, 1),
    endsOn: bsMonthEnd(bsYear, 12),
    isCurrent: true,
  });

  for (const [position, level] of STRUCTURE.entries()) {
    const [row] = await tx.insert(levels).values({ schoolId, name: level.name, kind: level.kind, position }).returning({ id: levels.id });
    await tx.insert(grades).values(level.grades.map((name, i) => ({ schoolId, levelId: row.id, name, position: position * 20 + i })));
  }

  await tx.insert(streams).values(["Science", "Management", "Humanities"].map((name) => ({ schoolId, name })));
  await tx.insert(gradingScales).values({ schoolId, name: "NEB letter grading", bands: NEB_BANDS, failBelow: 35 });
  await tx.insert(leaveTypes).values([
    { schoolId, name: "Casual", annualDays: 12 },
    { schoolId, name: "Sick", annualDays: 12 },
    { schoolId, name: "Home", annualDays: 18 },
  ]);
  await tx.insert(periods).values(
    PERIODS.map(([name, startsAt, endsAt, isBreak], position) => ({ schoolId, name, startsAt, endsAt, isBreak: !!isBreak, position })),
  );
}
