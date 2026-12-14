"use server";
import { autoNotify } from "@/lib/wa-notify";
import { and, eq, asc, desc, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { applicants, vacancies, interviewQuestions, interviewSlots, interviewAppointments, interviews } from "@/db/schema";
import { requireRole, requireAccess } from "@/lib/guard";
import { todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

const UUID = /^[0-9a-f-]{36}$/i;
const err = (error: string) => ({ ok: false as const, error });
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const posInt = (v: string | number | undefined, max: number) => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= max ? n : null; };

// ---- Vacancies ----
export async function addVacancy(i: { title: string; kind: "employee" | "guide"; city?: string; positions?: string | number }) {
  const s = await requireAccess("recruitment", "w");
  if (!i.title?.trim()) return err("المسمى الوظيفي مطلوب");
  const positions = posInt(i.positions ?? 1, 9999);
  if (!positions) return err("عدد الوظائف غير صحيح");
  await db.insert(vacancies).values({ companyId: s.companyId, title: i.title.trim(), kind: i.kind === "guide" ? "guide" : "employee", city: i.city?.trim() || null, positions: String(positions) });
  return { ok: true as const };
}
export async function listVacancies() {
  const s = await requireAccess("recruitment", "r");
  const vs = await db.select().from(vacancies).where(eq(vacancies.companyId, s.companyId)).orderBy(desc(vacancies.createdAt));
  const ap = await db.select({ vacancyId: applicants.vacancyId, status: applicants.status }).from(applicants).where(eq(applicants.companyId, s.companyId));
  return vs.map((v) => {
    const mine = ap.filter((a) => a.vacancyId === v.id);
    const filled = mine.filter((a) => a.status === "hired").length;
    return { ...v, positions: Number(v.positions), applications: mine.length, filled };
  });
}
export async function setVacancyStatus(id: string, status: "open" | "closed") {
  const s = await requireAccess("recruitment", "w");
  if (UUID.test(id)) await db.update(vacancies).set({ status }).where(and(eq(vacancies.id, id), eq(vacancies.companyId, s.companyId)));
  revalidatePath("/recruitment/vacancies");
}

// ---- Interview questions ----
export async function addQuestion(question: string) {
  const s = await requireAccess("recruitment", "w");
  if (!question?.trim()) return err("نص السؤال مطلوب");
  const [d] = await db.select({ id: interviewQuestions.id }).from(interviewQuestions).where(and(eq(interviewQuestions.companyId, s.companyId), eq(interviewQuestions.question, question.trim())));
  if (d) return err("السؤال موجود مسبقاً");
  await db.insert(interviewQuestions).values({ companyId: s.companyId, question: question.trim() });
  return { ok: true as const };
}
export async function listQuestions(onlyActive = false) {
  const s = await requireAccess("recruitment", "r");
  const rows = await db.select().from(interviewQuestions).where(eq(interviewQuestions.companyId, s.companyId)).orderBy(asc(interviewQuestions.question));
  return onlyActive ? rows.filter((q) => q.active) : rows;
}
export async function toggleQuestion(id: string) {
  const s = await requireAccess("recruitment", "w");
  if (!UUID.test(id)) return;
  const [q] = await db.select().from(interviewQuestions).where(and(eq(interviewQuestions.id, id), eq(interviewQuestions.companyId, s.companyId)));
  if (q) await db.update(interviewQuestions).set({ active: !q.active }).where(eq(interviewQuestions.id, id));
  revalidatePath("/recruitment/questions");
}

// ---- Slots ----
export async function addSlot(i: { date: string; startTime: string; endTime: string; capacity?: string | number; location?: string }, today = todayInRiyadh()) {
  const s = await requireAccess("recruitment", "w");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date ?? "")) return err("التاريخ مطلوب");
  if (i.date < today) return err("لا يمكن إنشاء فتحة في تاريخ سابق");
  if (!TIME.test(i.startTime ?? "") || !TIME.test(i.endTime ?? "")) return err("الوقت غير صحيح");
  if (i.endTime <= i.startTime) return err("وقت النهاية يجب أن يكون بعد البداية");
  const cap = posInt(i.capacity ?? 1, 500);
  if (!cap) return err("السعة غير صحيحة");
  await db.insert(interviewSlots).values({ companyId: s.companyId, date: i.date, startTime: i.startTime, endTime: i.endTime, capacity: String(cap), location: i.location?.trim() || null });
  return { ok: true as const };
}
export async function listSlots() {
  const s = await requireAccess("recruitment", "r");
  const slots = await db.select().from(interviewSlots).where(eq(interviewSlots.companyId, s.companyId)).orderBy(asc(interviewSlots.date), asc(interviewSlots.startTime));
  const booked = await db.select({ slotId: interviewAppointments.slotId }).from(interviewAppointments)
    .where(and(eq(interviewAppointments.companyId, s.companyId), eq(interviewAppointments.status, "scheduled")));
  return slots.map((x) => ({ ...x, capacity: Number(x.capacity), booked: booked.filter((b) => b.slotId === x.id).length }));
}

// ---- Appointments ----
export async function bookAppointment(applicantId: string, slotId: string, today = todayInRiyadh()) {
  const s = await requireAccess("recruitment", "w");
  if (!UUID.test(applicantId) || !UUID.test(slotId)) return err("بيانات غير صحيحة");
  const [a] = await db.select().from(applicants).where(and(eq(applicants.id, applicantId), eq(applicants.companyId, s.companyId)));
  if (!a) return err("المتقدم غير موجود");
  if (!["new", "selected"].includes(a.status)) return err("لا يمكن حجز موعد لهذا المتقدم");
  const [slot] = await db.select().from(interviewSlots).where(and(eq(interviewSlots.id, slotId), eq(interviewSlots.companyId, s.companyId)));
  if (!slot) return err("الفتحة غير موجودة");
  if (slot.date < today) return err("الفتحة منتهية");
  const [mine] = await db.select({ id: interviewAppointments.id }).from(interviewAppointments)
    .where(and(eq(interviewAppointments.applicantId, applicantId), eq(interviewAppointments.status, "scheduled")));
  if (mine) return err("لدى المتقدم موعد قائم");
  const [ap] = await db.insert(interviewAppointments).values({ companyId: s.companyId, applicantId, slotId }).returning({ id: interviewAppointments.id });
  // No transactions on the HTTP driver: re-count after insert and back out if concurrent bookings overfilled the slot.
  const taken = await db.select({ id: interviewAppointments.id }).from(interviewAppointments)
    .where(and(eq(interviewAppointments.slotId, slotId), eq(interviewAppointments.status, "scheduled")));
  if (taken.length > Number(slot.capacity)) {
    await db.delete(interviewAppointments).where(eq(interviewAppointments.id, ap.id));
    return err("الفتحة ممتلئة");
  }
  await autoNotify(s.companyId, applicantId, "appointment");
  if (a.status === "new") await db.update(applicants).set({ status: "selected" }).where(and(eq(applicants.id, applicantId), eq(applicants.status, "new")));
  return { ok: true as const };
}
export async function cancelAppointment(id: string) {
  const s = await requireAccess("recruitment", "w");
  if (UUID.test(id)) await db.update(interviewAppointments).set({ status: "cancelled" })
    .where(and(eq(interviewAppointments.id, id), eq(interviewAppointments.companyId, s.companyId), eq(interviewAppointments.status, "scheduled")));
  revalidatePath("/recruitment/appointments");
}
export async function listAppointments() {
  const s = await requireAccess("recruitment", "r");
  return db.select({ id: interviewAppointments.id, status: interviewAppointments.status, name: applicants.fullName, date: interviewSlots.date, start: interviewSlots.startTime, end: interviewSlots.endTime, location: interviewSlots.location })
    .from(interviewAppointments).innerJoin(applicants, eq(applicants.id, interviewAppointments.applicantId)).innerJoin(interviewSlots, eq(interviewSlots.id, interviewAppointments.slotId))
    .where(and(eq(interviewAppointments.companyId, s.companyId), ne(interviewAppointments.status, "cancelled"))).orderBy(asc(interviewSlots.date), asc(interviewSlots.startTime));
}

// ---- Interviews ----
export async function recordInterview(i: { applicantId: string; result: "pass" | "fail" | "hold"; ratings: Record<string, number>; notes?: Record<string, string>; summary?: string }) {
  const s = await requireAccess("recruitment", "w");
  if (!UUID.test(i.applicantId)) return err("المتقدم غير موجود");
  if (!["pass", "fail", "hold"].includes(i.result)) return err("النتيجة مطلوبة");
  const [a] = await db.select().from(applicants).where(and(eq(applicants.id, i.applicantId), eq(applicants.companyId, s.companyId)));
  if (!a) return err("المتقدم غير موجود");
  if (!["new", "selected", "interviewed"].includes(a.status)) return err("لا يمكن إجراء مقابلة لهذا المتقدم");
  const qs = await db.select().from(interviewQuestions).where(and(eq(interviewQuestions.companyId, s.companyId), eq(interviewQuestions.active, true)));
  const answers: { question: string; rating: number; note: string }[] = [];
  for (const q of qs) {
    const raw = i.ratings[q.id];
    if (raw === undefined || raw === null || (raw as unknown) === "") continue;
    const r = Number(raw);
    if (!Number.isInteger(r) || r < 1 || r > 5) return err("التقييم من 1 إلى 5");
    answers.push({ question: q.question, rating: r, note: i.notes?.[q.id]?.trim() ?? "" });
  }
  const score = answers.length ? Math.round((answers.reduce((t, x) => t + x.rating, 0) / answers.length) * 20) : null;
  await db.insert(interviews).values({ companyId: s.companyId, applicantId: a.id, result: i.result, score: score === null ? null : String(score), answers, notes: i.summary?.trim() || null, createdBy: s.userId });
  if (a.status !== "interviewed") await db.update(applicants).set({ status: "interviewed" }).where(and(eq(applicants.id, a.id), eq(applicants.companyId, s.companyId)));
  await db.update(interviewAppointments).set({ status: "done" }).where(and(eq(interviewAppointments.applicantId, a.id), eq(interviewAppointments.status, "scheduled")));
  return { ok: true as const, score };
}
export async function listInterviews() {
  const s = await requireAccess("recruitment", "r");
  return db.select({ id: interviews.id, name: applicants.fullName, result: interviews.result, score: interviews.score, notes: interviews.notes, createdAt: interviews.createdAt })
    .from(interviews).innerJoin(applicants, eq(applicants.id, interviews.applicantId)).where(eq(interviews.companyId, s.companyId)).orderBy(desc(interviews.createdAt));
}

// ---- form wrappers ----
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");
export async function addVacancyAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addVacancy({ title: str(fd, "title"), kind: str(fd, "kind") as "employee", city: str(fd, "city"), positions: str(fd, "positions") });
  if (r.ok) revalidatePath("/recruitment/vacancies"); return r;
}
export async function addQuestionAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addQuestion(str(fd, "question"));
  if (r.ok) revalidatePath("/recruitment/questions"); return r;
}
export async function addSlotAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await addSlot({ date: str(fd, "date"), startTime: str(fd, "startTime"), endTime: str(fd, "endTime"), capacity: str(fd, "capacity") || 1, location: str(fd, "location") });
  if (r.ok) revalidatePath("/recruitment/slots"); return r;
}
export async function bookAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await bookAppointment(str(fd, "applicantId"), str(fd, "slotId"));
  if (r.ok) { revalidatePath("/recruitment/appointments"); revalidatePath("/recruitment/slots"); } return r;
}
export async function interviewAction(_p: FormState, fd: FormData): Promise<FormState> {
  const ratings: Record<string, number> = {}; const notes: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("rating_") && String(v)) ratings[k.slice(7)] = Number(v);
    if (k.startsWith("note_")) notes[k.slice(5)] = String(v);
  }
  const r = await recordInterview({ applicantId: str(fd, "applicantId"), result: str(fd, "result") as "pass", ratings, notes, summary: str(fd, "summary") });
  if (r.ok) revalidatePath("/recruitment");
  return r.ok ? { ok: true } : r;
}
export async function vacancyStatusForm(id: string, status: "open" | "closed") { await setVacancyStatus(id, status); }
export async function toggleQuestionForm(id: string) { await toggleQuestion(id); }
export async function cancelAppointmentForm(id: string) { await cancelAppointment(id); }
