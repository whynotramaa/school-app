export type ModuleName = "attendance" | "academics" | "timetable" | "homework" | "exams" | "fees" | "notices" | "messages" | "events" | "transport";
export type Status = "present" | "absent" | "late" | "leave" | "paid" | "due" | "overdue" | "pending" | "approved" | "rejected" | "waiting" | "submitted" | "not-started" | "on-route" | "arrived" | "delayed" | "live" | "new";

export type Tone = "success" | "warning" | "error" | "brand" | "neutral";

export const STATUS: Record<Status, [tone: Tone, icon: string, label: string]> = {
  present: ["success", "check", "Present"],
  absent: ["error", "x", "Absent"],
  late: ["warning", "clock", "Late"],
  leave: ["neutral", "leaf", "On leave"],
  paid: ["success", "check", "Paid"],
  due: ["warning", "clock", "Due"],
  overdue: ["error", "alert", "Overdue"],
  pending: ["neutral", "clock", "Processing"],
  approved: ["success", "check", "Approved"],
  rejected: ["error", "x", "Declined"],
  waiting: ["warning", "clock", "Awaiting approval"],
  submitted: ["success", "check", "Submitted"],
  "not-started": ["neutral", "file", "Not started"],
  "on-route": ["brand", "bus", "On route"],
  arrived: ["success", "pin", "Arrived"],
  delayed: ["warning", "clock", "Delayed"],
  live: ["brand", "clock", "Now"],
  new: ["brand", "star", "New"],
};

export type ModuleTone = "attendance" | "academics" | "fees" | "notices" | "transport";

export const MODULES: Record<ModuleName, { tone: ModuleTone; glyph: string }> = {
  attendance: { tone: "attendance", glyph: "clipboard" },
  academics: { tone: "academics", glyph: "cap" },
  timetable: { tone: "academics", glyph: "timetable" },
  homework: { tone: "academics", glyph: "book" },
  exams: { tone: "academics", glyph: "file" },
  fees: { tone: "fees", glyph: "wallet" },
  notices: { tone: "notices", glyph: "megaphone" },
  messages: { tone: "notices", glyph: "message" },
  events: { tone: "notices", glyph: "calendar" },
  transport: { tone: "transport", glyph: "bus" },
};
