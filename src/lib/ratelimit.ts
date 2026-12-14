import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { authAttempts } from "@/db/schema";

const MIN = 60_000;

/** Records an attempt and says whether it is within `max` per window. Records first, so parallel requests cannot slip past. */
export async function allowAttempt(key: string, max: number, minutes = 15, now = new Date()): Promise<boolean> {
  const since = new Date(now.getTime() - minutes * MIN);
  await db.delete(authAttempts).where(and(eq(authAttempts.key, key), lt(authAttempts.createdAt, since)));
  await db.insert(authAttempts).values({ key, createdAt: now });
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(authAttempts).where(and(eq(authAttempts.key, key), gt(authAttempts.createdAt, since)));
  return n <= max;
}

export const clearAttempts = (key: string) => db.delete(authAttempts).where(eq(authAttempts.key, key));

export const TOO_MANY = "محاولات كثيرة، انتظر ربع ساعة وحاول مرة أخرى";
