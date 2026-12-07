"use server";
import { and, eq, lte, desc, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { tasks, communications, people } from "@/db/schema";
import { requireRole } from "@/lib/guard";
import { personInCompany, NO_PERSON } from "@/lib/ownership";
import { todayInRiyadh } from "@/lib/expiry";
import type { FormState } from "@/components/ActionForm";

export async function createTask(i: { title: string; dueDate?: string; reminderAt?: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!i.title?.trim()) return { ok: false as const, error: "العنوان مطلوب" };
  await db.insert(tasks).values({ companyId: s.companyId, title: i.title.trim(), dueDate: i.dueDate || null, reminderAt: i.reminderAt || null, assigneeUserId: s.userId });
  return { ok: true as const };
}
export async function completeTask(id: string) {
  const s = await requireRole("admin", "data_entry");
  await db.update(tasks).set({ status: "done" }).where(and(eq(tasks.id, id), eq(tasks.companyId, s.companyId)));
  revalidatePath("/tasks");
}
export async function listTasks() {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(tasks).where(eq(tasks.companyId, s.companyId)).orderBy(desc(tasks.dueDate));
}
/** Open tasks whose reminder date has arrived (Riyadh time). */
export async function dueTasks(today = todayInRiyadh()) {
  const s = await requireRole("admin", "data_entry");
  return db.select().from(tasks).where(and(eq(tasks.companyId, s.companyId), eq(tasks.status, "open"), isNotNull(tasks.reminderAt), lte(tasks.reminderAt, today)));
}
export async function logCommunication(i: { personId: string; note: string }) {
  const s = await requireRole("admin", "data_entry");
  if (!(await personInCompany(s.companyId, i.personId))) return NO_PERSON;
  if (!i.note?.trim()) return { ok: false as const, error: "الملاحظة مطلوبة" };
  await db.insert(communications).values({ companyId: s.companyId, personId: i.personId, note: i.note.trim(), createdBy: s.userId });
  return { ok: true as const };
}
export async function listCommunications() {
  const s = await requireRole("admin", "data_entry");
  return db.select({ id: communications.id, note: communications.note, createdAt: communications.createdAt, createdBy: communications.createdBy, personName: people.fullName })
    .from(communications).innerJoin(people, eq(people.id, communications.personId)).where(eq(communications.companyId, s.companyId)).orderBy(desc(communications.createdAt));
}
export async function createTaskAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await createTask({ title: String(fd.get("title")), dueDate: String(fd.get("dueDate") ?? ""), reminderAt: String(fd.get("reminderAt") ?? "") });
  if (r.ok) revalidatePath("/tasks");
  return r;
}
export async function logCommunicationAction(_p: FormState, fd: FormData): Promise<FormState> {
  const r = await logCommunication({ personId: String(fd.get("personId")), note: String(fd.get("note")) });
  if (r.ok) revalidatePath("/tasks");
  return r;
}
export async function completeTaskForm(id: string) { await completeTask(id); }
