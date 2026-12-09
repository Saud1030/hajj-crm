import { randomBytes } from "node:crypto";
import { and, eq, isNull, desc } from "drizzle-orm";
import { db } from "@/db";
import { people, locations, attendance } from "@/db/schema";
import { requireAccess, requireRole } from "./guard";
import { personInCompany } from "./ownership";
import { todayInRiyadh } from "./expiry";

export type Point = { lat: number; lng: number; accuracy?: number };
type Source = "checkin" | "checkout" | "live";

/** Admin/data_entry creates (or replaces) the person's private tracking link token. */
export async function generateTrackToken(personId: string) {
  const s = await requireAccess("attendance", "w");
  if (!(await personInCompany(s.companyId, personId))) throw new Error("الشخص غير موجود");
  const token = randomBytes(24).toString("base64url");
  await db.update(people).set({ trackToken: token }).where(and(eq(people.id, personId), eq(people.companyId, s.companyId)));
  return token;
}

export async function resolveToken(token: string) {
  if (!token || token.length < 20) return null;
  const [p] = await db.select({ personId: people.id, companyId: people.companyId, fullName: people.fullName }).from(people).where(eq(people.trackToken, token));
  return p ?? null;
}

export async function recordLocation(companyId: string, personId: string, pt: Point, source: Source) {
  const okNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
  if (!okNum(pt.lat) || !okNum(pt.lng) || pt.lat < -90 || pt.lat > 90 || pt.lng < -180 || pt.lng > 180) return { ok: false as const, error: "إحداثيات غير صحيحة" };
  if (!(await personInCompany(companyId, personId))) return { ok: false as const, error: "الشخص غير موجود" };
  await db.insert(locations).values({ companyId, personId, lat: pt.lat.toFixed(6), lng: pt.lng.toFixed(6), accuracy: okNum(pt.accuracy) ? pt.accuracy.toFixed(1) : null, source });
  return { ok: true as const };
}

export async function checkInWithLocation(companyId: string, personId: string, pt: Point) {
  const r = await recordLocation(companyId, personId, pt, "checkin");
  if (!r.ok) return r;
  const today = todayInRiyadh();
  const [existing] = await db.select({ id: attendance.id }).from(attendance).where(and(eq(attendance.companyId, companyId), eq(attendance.personId, personId), eq(attendance.workDate, today)));
  if (existing) return { ok: true as const, already: true };
  await db.insert(attendance).values({ companyId, personId, workDate: today, checkIn: new Date(), location: "GPS" });
  return { ok: true as const, already: false };
}

export async function checkOutWithLocation(companyId: string, personId: string, pt: Point) {
  const r = await recordLocation(companyId, personId, pt, "checkout");
  if (!r.ok) return r;
  const today = todayInRiyadh();
  const [open] = await db.select({ id: attendance.id }).from(attendance)
    .where(and(eq(attendance.companyId, companyId), eq(attendance.personId, personId), eq(attendance.workDate, today), isNull(attendance.checkOut))).orderBy(desc(attendance.checkIn));
  if (!open) return { ok: false as const, error: "لا يوجد حضور مفتوح اليوم" };
  await db.update(attendance).set({ checkOut: new Date() }).where(eq(attendance.id, open.id));
  return { ok: true as const };
}
