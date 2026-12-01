const OFFSET_MS = 5.75 * 3_600_000;

export const slotStart = (on: string, startTime: string, plusMinutes: number) => new Date(new Date(`${on}T${startTime.slice(0, 5)}:00Z`).getTime() - OFFSET_MS + plusMinutes * 60_000);
export const dayOf = (at: Date) => new Date(at.getTime() + OFFSET_MS).toISOString().slice(0, 10);
export const timeOf = (at: Date) => new Date(at.getTime() + OFFSET_MS).toISOString().slice(11, 16);
export const dayRange = (on: string) => ({ from: slotStart(on, "00:00", 0), to: slotStart(on, "00:00", 1440) });
