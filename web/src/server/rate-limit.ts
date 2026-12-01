import "server-only";
import { headers } from "next/headers";
import { and, count, eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { rateHits } from "@/db/schema";

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function allow(key: string, max: number, windowSeconds: number) {
  const since = new Date(Date.now() - windowSeconds * 1000);
  await db.delete(rateHits).where(and(eq(rateHits.key, key), lt(rateHits.at, since)));
  const [{ hits }] = await db.select({ hits: count() }).from(rateHits).where(eq(rateHits.key, key));
  if (hits >= max) return false;
  await db.insert(rateHits).values({ key });
  return true;
}
