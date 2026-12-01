"use server";

import { z } from "zod";
import { requireSession } from "@/server/context";
import { allow } from "@/server/rate-limit";
import { confirmSetup, regenerateRecovery, verifyLogin } from "@/server/two-factor";
import type { ActionResult } from "@campus/core/result";

const input = z.object({ code: z.string().trim().min(6).max(24) });
const TOO_MANY = "Too many attempts. Wait a minute, then try again.";
const WRONG = "That code didn't work. Check your authenticator app and try again.";

async function guarded<T>(run: (userId: string, sessionId: string, code: string) => Promise<T | null>, raw: unknown): Promise<ActionResult<T>> {
  const session = await requireSession();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: WRONG };
  if (!(await allow(`2fa:${session.user.id}`, 5, 60))) return { ok: false, error: TOO_MANY };
  const data = await run(session.user.id, session.session.id, parsed.data.code);
  return data === null ? { ok: false, error: WRONG } : { ok: true, data };
}

export async function confirmTwoFactor(raw: { code: string }) {
  return guarded((userId, sessionId, code) => confirmSetup(userId, sessionId, code), raw);
}

export async function verifyTwoFactor(raw: { code: string }) {
  return guarded(async (userId, sessionId, code) => ((await verifyLogin(userId, sessionId, code)) ? true : null), raw);
}

export async function regenerateRecoveryCodes(raw: { code: string }) {
  return guarded((userId, _sessionId, code) => regenerateRecovery(userId, code), raw);
}
