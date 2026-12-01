import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { twoFactor, twoFactorPasses } from "@/db/schema";
import type { Role } from "@campus/core/roles";

export const TWO_FACTOR_ROLES: readonly Role[] = ["owner", "principal", "accountant"];

const key = createHash("sha256").update(`campus-2fa:${process.env.BETTER_AUTH_SECRET}`).digest();
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function seal(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}

function unseal(sealed: string) {
  const [iv, tag, body] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

function base32(bytes: Buffer) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return bits ? out + ALPHABET[(value << (5 - bits)) & 31] : out;
}

function fromBase32(text: string) {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of text) {
    value = (value << 5) | ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function code(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const offset = hmac[19] & 15;
  const bin = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(bin % 1_000_000).padStart(6, "0");
}

function matchStep(secret: string, input: string, after: number) {
  const now = Math.floor(Date.now() / 30_000);
  for (const step of [now - 1, now, now + 1]) {
    if (step <= after) continue;
    const expected = Buffer.from(code(secret, step));
    const given = Buffer.from(input);
    if (given.length === expected.length && timingSafeEqual(given, expected)) return step;
  }
  return null;
}

const hashCode = (value: string) => createHash("sha256").update(value.trim().toLowerCase()).digest("hex");

function newRecoveryCodes() {
  const plain = Array.from({ length: 10 }, () => {
    const hex = randomBytes(5).toString("hex");
    return `${hex.slice(0, 5)}-${hex.slice(5)}`;
  });
  return { plain, hashed: plain.map(hashCode) };
}

export async function twoFactorStatus(userId: string) {
  const [row] = await db.select({ confirmedAt: twoFactor.confirmedAt, left: twoFactor.recoveryCodes }).from(twoFactor).where(eq(twoFactor.userId, userId));
  return { enabled: !!row?.confirmedAt, confirmedAt: row?.confirmedAt ?? null, recoveryLeft: row?.confirmedAt ? row.left.length : 0 };
}

export async function hasTwoFactorPass(sessionId: string) {
  const [row] = await db.select({ at: twoFactorPasses.at }).from(twoFactorPasses).where(eq(twoFactorPasses.sessionId, sessionId));
  return !!row;
}

export async function beginSetup(userId: string, email: string) {
  const [existing] = await db.select({ confirmedAt: twoFactor.confirmedAt }).from(twoFactor).where(eq(twoFactor.userId, userId));
  if (existing?.confirmedAt) throw new Error("Two-step login is already on.");
  const secret = base32(randomBytes(20));
  const values = { secret: seal(secret), recoveryCodes: [], lastStep: 0, confirmedAt: null };
  await db.insert(twoFactor).values({ userId, ...values }).onConflictDoUpdate({ target: twoFactor.userId, set: values });
  const uri = `otpauth://totp/${encodeURIComponent(`Campus:${email}`)}?secret=${secret}&issuer=Campus&algorithm=SHA1&digits=6&period=30`;
  return { secret, uri };
}

export async function confirmSetup(userId: string, sessionId: string, input: string) {
  const [row] = await db.select().from(twoFactor).where(and(eq(twoFactor.userId, userId)));
  if (!row || row.confirmedAt) return null;
  const step = matchStep(unseal(row.secret), input.trim(), 0);
  if (step === null) return null;
  const { plain, hashed } = newRecoveryCodes();
  await db.transaction(async (tx) => {
    await tx.update(twoFactor).set({ confirmedAt: new Date(), lastStep: step, recoveryCodes: hashed }).where(eq(twoFactor.userId, userId));
    await tx.insert(twoFactorPasses).values({ sessionId }).onConflictDoNothing();
  });
  return plain;
}

export async function verifyLogin(userId: string, sessionId: string, input: string) {
  const [row] = await db.select().from(twoFactor).where(and(eq(twoFactor.userId, userId), isNotNull(twoFactor.confirmedAt)));
  if (!row) return false;
  const value = input.trim();
  let ok = false;
  if (/^\d{6}$/.test(value)) {
    const step = matchStep(unseal(row.secret), value, row.lastStep);
    if (step !== null) {
      const claimed = await db.update(twoFactor).set({ lastStep: step }).where(and(eq(twoFactor.userId, userId), eq(twoFactor.lastStep, row.lastStep))).returning({ userId: twoFactor.userId });
      ok = claimed.length > 0;
    }
  } else {
    const hash = hashCode(value);
    const claimed = await db
      .update(twoFactor)
      .set({ recoveryCodes: sql`array_remove(${twoFactor.recoveryCodes}, ${hash})` })
      .where(and(eq(twoFactor.userId, userId), sql`${hash} = any(${twoFactor.recoveryCodes})`))
      .returning({ userId: twoFactor.userId });
    ok = claimed.length > 0;
  }
  if (ok) await db.insert(twoFactorPasses).values({ sessionId }).onConflictDoNothing();
  return ok;
}

export async function regenerateRecovery(userId: string, input: string) {
  const [row] = await db.select().from(twoFactor).where(and(eq(twoFactor.userId, userId), isNotNull(twoFactor.confirmedAt)));
  if (!row) return null;
  const step = matchStep(unseal(row.secret), input.trim(), row.lastStep);
  if (step === null) return null;
  const { plain, hashed } = newRecoveryCodes();
  await db.update(twoFactor).set({ recoveryCodes: hashed, lastStep: step }).where(eq(twoFactor.userId, userId));
  return plain;
}
