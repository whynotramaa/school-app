export type ExamStatus = "draft" | "marks_open" | "locked" | "published";

export const STATUS_LABEL: Record<ExamStatus, string> = { draft: "Draft", marks_open: "Marks open", locked: "Locked", published: "Published" };
export const STATUS_PILL = { draft: "not-started", marks_open: "pending", locked: "submitted", published: "approved" } as const;

export const REPORT_TITLES = { pre_primary: "Progress report", basic: "Progress report", secondary: "Secondary level report card", plus_two: "Higher secondary report card" } as const;
export const CAS_RATINGS = ["", "Beginning", "Developing", "Proficient", "Exceeding"];
