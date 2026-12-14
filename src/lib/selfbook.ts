import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applicants, interviewSlots, interviewAppointments } from "@/db/schema";
import { normalizeDigits } from "./normalize";
import { todayInRiyadh } from "./expiry";
import { allowAttempt, clearAttempts, TOO_MANY } from "./ratelimit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const err = (error: string) => ({ ok: false as const, error });
/** Guides book only after the admin approves their file; employees may book right away. */
const openFor = (kind: string) => (kind === "guide" ? ["selected"] : ["new", "selected"]);

export type MyInterview = {
  appointment: { id: string; date: string; start: string; end: string; location: string | null } | null;
  slots: { id: string; date: string; start: string; end: string; location: string | null; left: number }[];
  canChange: boolean;
};

/** What the applicant (identified by the unguessable card id) may see: own appointment + open slots. */
export async function getMyInterview(applicantId: string, today = todayInRiyadh()): Promise<MyInterview | null> {
  if (!UUID.test(applicantId)) return null;
  const [a] = await db.select({ companyId: applicants.companyId, status: applicants.status, kind: applicants.kind }).from(applicants).where(eq(applicants.id, applicantId));
  if (!a) return null;
  const mine = await db.select({ id: interviewAppointments.id, slotId: interviewAppointments.slotId, date: interviewSlots.date, start: interviewSlots.startTime, end: interviewSlots.endTime, location: interviewSlots.location })
    .from(interviewAppointments).innerJoin(interviewSlots, eq(interviewSlots.id, interviewAppointments.slotId))
    .where(and(eq(interviewAppointments.applicantId, applicantId), eq(interviewAppointments.status, "scheduled")));
  const appointment = mine[0] ? { id: mine[0].id, date: mine[0].date, start: mine[0].start, end: mine[0].end, location: mine[0].location } : null;
  const canChange = openFor(a.kind).includes(a.status);
  if (!canChange) return { appointment, slots: [], canChange };
  const [slots, taken] = await Promise.all([
    db.select().from(interviewSlots).where(eq(interviewSlots.companyId, a.companyId)).orderBy(asc(interviewSlots.date), asc(interviewSlots.startTime)),
    db.select({ slotId: interviewAppointments.slotId }).from(interviewAppointments).where(and(eq(interviewAppointments.companyId, a.companyId), eq(interviewAppointments.status, "scheduled"))),
  ]);
  const open = slots.map((s) => ({ id: s.id, date: s.date, start: s.startTime, end: s.endTime, location: s.location, left: Number(s.capacity) - taken.filter((t) => t.slotId === s.id).length }))
    .filter((s) => s.date >= today && s.left > 0 && s.id !== mine[0]?.slotId);
  return { appointment, slots: open, canChange };
}

/** Applicant books or moves their own interview. Proof of identity: last 4 digits of the phone registered with. */
export async function selfBook(applicantId: string, slotId: string, last4: string, today = todayInRiyadh(), verified = false) {
  if (!UUID.test(applicantId) || !UUID.test(slotId)) return err("بيانات غير صحيحة");
  const [a] = await db.select().from(applicants).where(eq(applicants.id, applicantId));
  if (!a) return err("البطاقة غير موجودة");
  if (!openFor(a.kind).includes(a.status)) return err("لا يمكن تغيير الموعد في حالتك الحالية");
  if (!(await allowAttempt(`book:${applicantId}`, 5))) return err(TOO_MANY);
  const proof = normalizeDigits(a.phone ?? a.nationalId ?? "");
  const given = normalizeDigits(last4 ?? "");
  if (!verified && proof.length >= 4 && !(given.length === 4 && proof.endsWith(given))) return err("آخر 4 أرقام من الجوال غير صحيحة");
  await clearAttempts(`book:${applicantId}`);
  const [slot] = await db.select().from(interviewSlots).where(and(eq(interviewSlots.id, slotId), eq(interviewSlots.companyId, a.companyId)));
  if (!slot) return err("الموعد غير موجود");
  if (slot.date < today) return err("هذا الموعد انتهى");
  const [old] = await db.select({ id: interviewAppointments.id, slotId: interviewAppointments.slotId }).from(interviewAppointments)
    .where(and(eq(interviewAppointments.applicantId, applicantId), eq(interviewAppointments.status, "scheduled")));
  if (old?.slotId === slotId) return err("هذا هو موعدك الحالي");
  const [ap] = await db.insert(interviewAppointments).values({ companyId: a.companyId, applicantId, slotId }).returning({ id: interviewAppointments.id });
  // No transactions on the HTTP driver: re-count and back out if concurrent bookings overfilled the slot.
  const taken = await db.select({ id: interviewAppointments.id }).from(interviewAppointments).where(and(eq(interviewAppointments.slotId, slotId), eq(interviewAppointments.status, "scheduled")));
  if (taken.length > Number(slot.capacity)) {
    await db.delete(interviewAppointments).where(eq(interviewAppointments.id, ap.id));
    return err("الموعد امتلأ، اختر موعداً آخر");
  }
  if (old) await db.update(interviewAppointments).set({ status: "cancelled" }).where(eq(interviewAppointments.id, old.id));
  if (a.status === "new") await db.update(applicants).set({ status: "selected" }).where(and(eq(applicants.id, applicantId), eq(applicants.status, "new")));
  return { ok: true as const };
}

const addMinutes = (t: string, m: number) => { const [h, mi] = t.split(":").map(Number); const v = Math.min(h * 60 + mi + m, 23 * 60 + 59); return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`; };

/** The applicant picks any day and hour themselves; a private 30-minute slot is created for them. */
export async function selfBookCustom(applicantId: string, dateStr: string, timeStr: string, today = todayInRiyadh()) {
  if (!UUID.test(applicantId)) return err("بيانات غير صحيحة");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr ?? "") || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr ?? "")) return err("اختر اليوم والساعة");
  if (dateStr < today) return err("اختر يوماً قادماً");
  const [a] = await db.select().from(applicants).where(eq(applicants.id, applicantId));
  if (!a) return err("البطاقة غير موجودة");
  if (!openFor(a.kind).includes(a.status)) return err("لا يمكن تغيير الموعد في حالتك الحالية");
  if (!(await allowAttempt(`book:${applicantId}`, 10))) return err(TOO_MANY);
  const [old] = await db.select({ id: interviewAppointments.id }).from(interviewAppointments)
    .where(and(eq(interviewAppointments.applicantId, applicantId), eq(interviewAppointments.status, "scheduled")));
  const [slot] = await db.insert(interviewSlots).values({ companyId: a.companyId, date: dateStr, startTime: timeStr, endTime: addMinutes(timeStr, 30), capacity: "1" }).returning({ id: interviewSlots.id });
  await db.insert(interviewAppointments).values({ companyId: a.companyId, applicantId, slotId: slot.id });
  if (old) await db.update(interviewAppointments).set({ status: "cancelled" }).where(eq(interviewAppointments.id, old.id));
  if (a.status === "new") await db.update(applicants).set({ status: "selected" }).where(and(eq(applicants.id, applicantId), eq(applicants.status, "new")));
  return { ok: true as const };
}
