import { and, eq, isNull, desc } from "drizzle-orm";
import { db } from "@/db";
import { applicants, attendance, people, projectAssignments, projects } from "@/db/schema";
import { todayInRiyadh } from "./expiry";
import { recordLocation, type Point } from "./locations";

const DEAD = ["rejected", "terminated", "resigned", "ended"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Same spot (about 100 m) gives the same label, so the location page can count people per place. */
export const gpsLabel = (pt: Point) => `GPS ${pt.lat.toFixed(3)}, ${pt.lng.toFixed(3)}`;

/** Scan of a card: first scan of the day checks in, the next one checks out, and a later one checks in again. */
export async function punchByCard(companyId: string, cardId: string, location?: string, now = new Date(), pt?: Point) {
  if (!UUID.test(cardId)) return { ok: false as const, error: "رمز غير صحيح" };
  const [a] = await db.select({ personId: applicants.personId, status: applicants.status, fullName: applicants.fullName }).from(applicants).where(and(eq(applicants.id, cardId), eq(applicants.companyId, companyId)));
  if (!a) return { ok: false as const, error: "البطاقة غير موجودة" };
  if (DEAD.includes(a.status)) return { ok: false as const, error: "البطاقة غير سارية" };
  if (!a.personId) return { ok: false as const, error: "صاحب البطاقة لم يُعتمد موظفاً بعد، حوّله من التوظيف أولاً" };
  const [p] = await db.select({ id: people.id, fullName: people.fullName, status: people.status }).from(people).where(and(eq(people.id, a.personId), eq(people.companyId, companyId)));
  if (!p || p.status !== "active") return { ok: false as const, error: "الموظف غير فعّال" };
  const today = todayInRiyadh(now);
  const [open] = await db.select({ id: attendance.id }).from(attendance)
    .where(and(eq(attendance.companyId, companyId), eq(attendance.personId, p.id), eq(attendance.workDate, today), isNull(attendance.checkOut))).orderBy(desc(attendance.checkIn)).limit(1);
  // Where the card was scanned: saved on the map, and (when no place name was typed) used as the attendance location.
  const gps = pt && Number.isFinite(pt.lat) && Number.isFinite(pt.lng) && (await recordLocation(companyId, p.id, pt, open ? "checkout" : "checkin")).ok ? pt : null;
  if (open) {
    await db.update(attendance).set({ checkOut: now }).where(eq(attendance.id, open.id));
    return { ok: true as const, action: "out" as const, name: p.fullName, at: now.toISOString() };
  }
  const [asg] = await db.select({ projectId: projectAssignments.projectId }).from(projectAssignments).innerJoin(projects, eq(projects.id, projectAssignments.projectId))
    .where(and(eq(projectAssignments.companyId, companyId), eq(projectAssignments.personId, p.id), eq(projects.status, "active"))).limit(1);
  await db.insert(attendance).values({ companyId, personId: p.id, projectId: asg?.projectId ?? null, workDate: today, checkIn: now, location: location?.trim() || (gps ? gpsLabel(gps) : null) });
  return { ok: true as const, action: "in" as const, name: p.fullName, at: now.toISOString() };
}
