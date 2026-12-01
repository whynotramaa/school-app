import { z } from "zod";

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const requiredText = (message = "Required") => z.string().trim().min(1, message);
export const optionalText = z.preprocess(blankToNull, z.string().trim().nullable()).optional().transform((v) => v ?? null);
export const uuid = z.uuid("Choose an option");
export const optionalUuid = z.preprocess(blankToNull, z.uuid().nullable()).optional().transform((v) => v ?? null);
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
export const optionalDate = z.preprocess(blankToNull, isoDate.nullable()).optional().transform((v) => v ?? null);
export const checkbox = z.preprocess((v) => v === "on" || v === true || v === "true", z.boolean());
export const rupeesToPaisa = z.coerce.number({ message: "Enter an amount" }).min(0, "Can't be negative").transform((r) => Math.round(r * 100));
export const optionalInt = z.preprocess(blankToNull, z.coerce.number().int().nullable()).optional().transform((v) => v ?? null);
export const ids = z.preprocess((v) => (v == null ? [] : Array.isArray(v) ? v : [v]), z.array(z.uuid()));
export const time = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Enter a time");
export const image = z.instanceof(File).optional().transform((f) => (f && f.size > 0 ? f : undefined));
